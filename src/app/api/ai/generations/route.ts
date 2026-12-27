import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { AiConfigError, getAiGenerationLimits, getAiTextConfig } from '@/lib/ai/config'
import {
  countActiveJobs,
  countJobsSince,
  findClientRequestJob,
  findJobWithAssets,
  insertGenerationJob,
  listGenerationJobs,
  runGenerationJob,
  validateGenerationPayload,
} from '@/lib/ai/generation-service'

function createSupabaseClient() {
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookies().get(name)?.value
        },
      },
    }
  )
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// GET /api/ai/generations?limit=20&status=failed — list the user's jobs.
export async function GET(request: Request) {
  const supabase = createSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Bu işlem için giriş yapmalısınız.' }, { status: 401 })
  }

  const params = new URL(request.url).searchParams
  const limitRaw = Number(params.get('limit') ?? '20')
  const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(Math.trunc(limitRaw), 1), 50) : 20
  const status = params.get('status') ?? undefined

  const jobs = await listGenerationJobs(supabase, user.id, { limit, status: status ?? undefined })
  return NextResponse.json({ jobs })
}

// POST /api/ai/generations
// Creates a text generation job and runs it inline. Returns the final job
// (status completed | failed) plus the generated asset when successful.
export async function POST(request: Request) {
  const supabase = createSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Bu işlem için giriş yapmalısınız.' }, { status: 401 })
  }

  const limits = getAiGenerationLimits()
  const body = await request.json().catch(() => null)
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Geçersiz istek gövdesi.' }, { status: 400 })
  }

  const validated = validateGenerationPayload(body, limits.maxPromptChars, limits.maxOutputTokens)
  if (!validated.ok) {
    return NextResponse.json({ error: validated.error }, { status: 400 })
  }

  // Workspace ownership: explicit id (validated) or the user's single workspace.
  const requestedWorkspaceId =
    typeof body.workspaceId === 'string' && UUID_RE.test(body.workspaceId) ? body.workspaceId : null

  let workspaceId: string | null = null
  if (requestedWorkspaceId) {
    const { data: workspace } = await supabase
      .from('business_workspaces')
      .select('id')
      .eq('id', requestedWorkspaceId)
      .eq('user_id', user.id)
      .maybeSingle()
    if (!workspace) {
      return NextResponse.json(
        { error: 'İşletme bulunamadı veya bu işletmeye erişim izniniz yok.' },
        { status: 403 }
      )
    }
    workspaceId = (workspace as { id: string }).id
  } else {
    const { data: workspaces } = await supabase
      .from('business_workspaces')
      .select('id')
      .order('created_at', { ascending: true })
      .limit(1)
    workspaceId = workspaces?.[0]?.id ?? null
  }

  if (!workspaceId) {
    return NextResponse.json(
      { error: 'İşletme bulunamadı. Lütfen önce işletmenizi oluşturun.' },
      { status: 400 }
    )
  }

  // Optional media linkage (must be owned by the user).
  let sourceMediaId: string | null = null
  if (typeof body.sourceMediaId === 'string' && UUID_RE.test(body.sourceMediaId)) {
    const { data: media } = await supabase
      .from('media_files')
      .select('id')
      .eq('id', body.sourceMediaId)
      .eq('user_id', user.id)
      .maybeSingle()
    if (!media) {
      return NextResponse.json({ error: 'Belirtilen medya bulunamadı veya size ait değil.' }, { status: 403 })
    }
    sourceMediaId = body.sourceMediaId
  }

  // Optional catalog linkage (Composer product selector) — ownership checked
  // through the workspace chain (catalog_items is workspace-scoped), and
  // product facts injected into the prompt from the database, never invented.
  let catalogPromptContext: string | null = null
  let catalogItemId: string | null = null
  if (typeof body.catalogItemId === 'string' && UUID_RE.test(body.catalogItemId)) {
    const { data: item } = await supabase
      .from('catalog_items')
      .select('id, workspace_id, name, description, price, currency, type')
      .eq('id', body.catalogItemId)
      .maybeSingle()
    if (!item || item.workspace_id !== workspaceId) {
      return NextResponse.json({ error: 'Belirtilen ürün/hizmet bulunamadı veya size ait değil.' }, { status: 403 })
    }
    catalogItemId = (item as { id: string }).id
    const typed = item as { name: string; description: string | null; price: number | null; currency: string | null; type: string }
    const kind = typed.type === 'service' ? 'Hizmet' : 'Ürün'
    const priceText =
      typed.price === null
        ? 'FİYAT BELİRTİLMEMİŞ (fiyat uydurma; gerekiyorsa [FİYAT] yer tutucusu kullan)'
        : new Intl.NumberFormat('tr-TR', { style: 'currency', currency: typed.currency || 'TRY' }).format(Number(typed.price))
    catalogPromptContext = `Ürün/hizmet bağlamı: [${kind}] ${typed.name} — ${typed.description ?? 'açıklama yok'} — ${priceText}`
  }

  // Optional idempotency: the same clientRequestId returns the original job.
  const clientRequestId =
    typeof body.clientRequestId === 'string' && UUID_RE.test(body.clientRequestId)
      ? body.clientRequestId
      : null
  if (clientRequestId) {
    const existing = await findClientRequestJob(supabase, user.id, clientRequestId)
    if (existing) {
      const withAssets = await findJobWithAssets(supabase, user.id, existing.id)
      return NextResponse.json({ job: existing, assets: withAssets?.assets ?? [], deduplicated: true })
    }
  }

  // Usage guardrails.
  const startOfDay = new Date()
  startOfDay.setHours(0, 0, 0, 0)
  const jobsToday = await countJobsSince(supabase, user.id, startOfDay.toISOString())
  if (jobsToday >= limits.maxJobsPerDayPerUser) {
    return NextResponse.json(
      { error: `Günlük üretim limitinize ulaştınız (${limits.maxJobsPerDayPerUser}). Yarın tekrar deneyin.` },
      { status: 429 }
    )
  }
  const activeJobs = await countActiveJobs(supabase, user.id)
  if (activeJobs >= limits.maxActiveJobsPerUser) {
    return NextResponse.json(
      { error: 'Devam eden işlemleriniz var. Lütfen tamamlanmalarını bekleyin.' },
      { status: 429 }
    )
  }

  // Provider configuration (server-side only; details never reach the client).
  let textConfig
  try {
    textConfig = getAiTextConfig()
  } catch (error) {
    console.error('[ai] provider not configured:', error instanceof AiConfigError ? error.message : error)
    return NextResponse.json(
      { error: 'AI servisi şu anda kullanılamıyor. Lütfen daha sonra tekrar deneyin.' },
      { status: 503 }
    )
  }

  const job = await insertGenerationJob(supabase, {
    user_id: user.id,
    workspace_id: workspaceId,
    source_media_id: sourceMediaId,
    catalog_item_id: catalogItemId,
    params: validated.value,
    promptContext: catalogPromptContext,
    provider: textConfig.provider,
    model: textConfig.model,
    client_request_id: clientRequestId,
  })

  const outcome = await runGenerationJob(supabase, job, textConfig)
  return NextResponse.json({ job: outcome.job, asset: outcome.asset, error: outcome.error ?? null })
}
