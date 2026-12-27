import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { buildBusinessContext, type BusinessContext } from '@/lib/ai/business-context'
import { buildRecommendationMessages, validateRecommendations } from '@/lib/ai/marketing-brain'
import { extractJsonContent } from '@/lib/ai/text-client'
import { runCapabilityText } from '@/lib/ai/text-adapter'
import { countJobsSince } from '@/lib/ai/generation-service'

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

const MAX_PER_DAY = 10
const COOLDOWN_MS = 5 * 60 * 1000

// GET /api/ai/recommendations — the user's recent recommendations.
export async function GET(request: Request) {
  const supabase = createSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Bu işlem için giriş yapmalısınız.' }, { status: 401 })
  }

  const params = new URL(request.url).searchParams
  const limitRaw = Number(params.get('limit') ?? '12')
  const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(Math.trunc(limitRaw), 1), 30) : 12

  const { data } = await supabase
    .from('marketing_recommendations')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit)

  return NextResponse.json({ recommendations: data ?? [] })
}

// POST /api/ai/recommendations — Marketing Brain: generates up to 3 task
// suggestions from the business context (BI + catalog + media + approvals).
export async function POST(request: Request) {
  const supabase = createSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Bu işlem için giriş yapmalısınız.' }, { status: 401 })
  }

  const body = await request.json().catch(() => null)
  const requestedWorkspaceId =
    body && typeof body === 'object' && typeof (body as Record<string, unknown>).workspaceId === 'string'
      ? (body as Record<string, string>).workspaceId
      : null

  let workspaceId: string | null = null
  if (requestedWorkspaceId && /^[0-9a-f-]{36}$/i.test(requestedWorkspaceId)) {
    const { data: workspace } = await supabase
      .from('business_workspaces')
      .select('id')
      .eq('id', requestedWorkspaceId)
      .eq('user_id', user.id)
      .maybeSingle()
    if (!workspace) {
      return NextResponse.json({ error: 'İşletme bulunamadı veya size ait değil.' }, { status: 403 })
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
    return NextResponse.json({ error: 'İşletme bulunamadı. Lütfen önce işletmenizi oluşturun.' }, { status: 400 })
  }

  // Cooldown + daily cap — free-tier quota protection.
  const startOfDay = new Date()
  startOfDay.setHours(0, 0, 0, 0)
  const today = await countJobsSince(supabase, user.id, startOfDay.toISOString())
  if (today >= MAX_PER_DAY) {
    return NextResponse.json(
      { error: `Günlük öneri limitinize ulaştınız (${MAX_PER_DAY}). Yarın tekrar deneyin.` },
      { status: 429 }
    )
  }
  const { data: latest } = await supabase
    .from('marketing_recommendations')
    .select('created_at')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (latest?.created_at && Date.now() - Date.parse(latest.created_at) < COOLDOWN_MS) {
    return NextResponse.json(
      { error: 'Öneriler yakın zamanda üretildi. Lütfen birkaç dakika sonra tekrar deneyin.' },
      { status: 429 }
    )
  }

  // Business Intelligence context (deterministic, from the database).
  let context
  try {
    context = await buildBusinessContext(supabase, user.id, workspaceId)
  } catch {
    return NextResponse.json({ error: 'İşletme bağlamı oluşturulamadı.' }, { status: 500 })
  }

  // Marketing Brain: structured recommendation generation through the router.
  try {
    const { result, model } = await runCapabilityText('structured_text', {
      messages: buildRecommendationMessages(context),
      jsonMode: true,
      temperature: 0.8,
      maxTokens: 1200,
    })

    let parsed: unknown
    try {
      parsed = extractJsonContent<unknown>(result)
    } catch {
      return NextResponse.json({ error: 'AI önerileri beklenen biçimde değildi. Lütfen tekrar deneyin.' }, { status: 502 })
    }

    const validated = validateRecommendations(parsed, context)
    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 502 })
    }

    const rows = validated.recommendations.map((draft) => ({
      user_id: user.id,
      workspace_id: workspaceId!,
      title: draft.title,
      objective: draft.objective,
      content_type: draft.content_type,
      related_catalog_item_name: draft.related_catalog_item_name,
      target_audience: draft.target_audience,
      required_media: draft.required_media,
      expected_output: draft.expected_output,
      missing_info: draft.missing_info,
      requires_approval: draft.requires_approval,
      status: 'new',
      provider: model.provider,
      model: model.modelId,
    }))

    const { data: inserted, error } = await supabase
      .from('marketing_recommendations')
      .insert(rows)
      .select()

    if (error || !inserted) {
      return NextResponse.json({ error: 'Öneriler kaydedilemedi.' }, { status: 500 })
    }

    return NextResponse.json({ recommendations: inserted })
  } catch (error) {
    console.error('[ai] recommendation generation failed:', error)
    const message = error instanceof Error && error.name === 'NoModelAvailableError'
      ? error.message
      : 'Öneriler üretilemedi. Lütfen tekrar deneyin.'
    return NextResponse.json({ error: message }, { status: 502 })
  }
}
