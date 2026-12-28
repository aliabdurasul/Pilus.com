import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { selectModel } from '@/lib/ai/model-registry'
import { runImageGeneration } from '@/lib/ai/image-adapter'
import { renderAdCreative, type AdFormat } from '@/lib/ai/text-overlay'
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

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const VALID_FORMATS: AdFormat[] = ['1:1', '4:5']
const MAX_CAMPAIGN_FIELD = 80

function sanitize(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.replace(/\s+/g, ' ').trim()
  return trimmed === '' ? null : trimmed.slice(0, max)
}

/**
 * POST /api/ai/creative
 * Image creative pipeline: source media (user-uploaded product photo) →
 * AI image generation/editing (provider adapter) → programmatic Turkish
 * text overlay (satori+sharp) → private storage + generated_assets.
 *
 * Body: { sourceMediaId, prompt, format ('1:1'|'4:5'),
 *         campaignTitle?, priceText?, discountText?, brandName?, workspaceId? }
 */
export async function POST(request: Request) {
  const supabase = createSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Bu işlem için giriş yapmalısınız.' }, { status: 401 })
  }

  const limitsRaw = process.env.AI_MAX_JOBS_PER_DAY_PER_USER ?? '20'
  const maxPerDay = Math.min(Math.max(Number(limitsRaw) || 20, 1), 500)
  const startOfDay = new Date()
  startOfDay.setHours(0, 0, 0, 0)
  const jobsToday = await countJobsSince(supabase, user.id, startOfDay.toISOString())
  if (jobsToday >= maxPerDay) {
    return NextResponse.json(
      { error: `Günlük üretim limitinize ulaştınız (${maxPerDay}). Yarın tekrar deneyin.` },
      { status: 429 }
    )
  }

  const body = await request.json().catch(() => null)
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Geçersiz istek gövdesi.' }, { status: 400 })
  }

  const sourceMediaId = typeof body.sourceMediaId === 'string' && UUID_RE.test(body.sourceMediaId) ? body.sourceMediaId : null
  const prompt = sanitize(body.prompt, 2000) ?? 'Profesyonel bir reklam görseli hazırla.'
  const format: AdFormat = VALID_FORMATS.includes(body.format) ? body.format : '1:1'
  const campaignTitle = sanitize(body.campaignTitle, MAX_CAMPAIGN_FIELD)
  const priceText = sanitize(body.priceText, MAX_CAMPAIGN_FIELD)
  const discountText = sanitize(body.discountText, MAX_CAMPAIGN_FIELD)
  const brandName = sanitize(body.brandName, 60)

  if (!sourceMediaId) {
    return NextResponse.json({ error: 'Reklam görseli için önce bir ürün fotoğrafı yükleyin.' }, { status: 400 })
  }

  // Workspace ownership (explicit or first workspace)
  let workspaceId: string | null = null
  const requestedWorkspaceId = typeof body.workspaceId === 'string' && UUID_RE.test(body.workspaceId) ? body.workspaceId : null
  if (requestedWorkspaceId) {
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

  // Source media: load the private object (ownership via user_id + workspace).
  const { data: media } = await supabase
    .from('media_files')
    .select('id, storage_path, mime_type')
    .eq('id', sourceMediaId)
    .eq('user_id', user.id)
    .maybeSingle()
  if (!media) {
    return NextResponse.json({ error: 'Ürün fotoğrafı bulunamadı veya size ait değil.' }, { status: 404 })
  }

  // Capability routing: only models with a real image adapter qualify.
  let model
  try {
    model = selectModel('image_editing')
  } catch (error) {
    console.error('[ai] creative routing failed:', error)
    return NextResponse.json({ error: 'Görsel üretim sağlayıcısı yapılandırılmamış.' }, { status: 503 })
  }
  if (!model) {
    return NextResponse.json(
      { error: 'Görsel üretimi için kullanılabilir bir sağlayıcı yok. Ücretsiz katmanda görsel üretimi bulunmuyor; ücretli erişim gerekiyor.' },
      { status: 503 }
    )
  }

  // Load the private source object from storage.
  const { data: { session } } = await supabase.auth.getSession()
  const accessToken = session?.access_token
  if (!accessToken) {
    return NextResponse.json({ error: 'Oturum doğrulanamadı. Lütfen tekrar giriş yapın.' }, { status: 401 })
  }
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  const sourceRes = await fetch(
    `${supabaseUrl}/storage/v1/object/media/${media.storage_path}`,
    { headers: { Authorization: `Bearer ${accessToken}`, apikey: supabaseAnonKey } }
  )
  if (!sourceRes.ok) {
    return NextResponse.json({ error: 'Ürün fotoğrafı depodan okunamadı. Lütfen tekrar yükleyin.' }, { status: 400 })
  }
  const sourceImage = {
    data: Buffer.from(await sourceRes.arrayBuffer()),
    mimeType: media.mime_type,
  }

  // Image generation/editing through the provider adapter.
  let generated: { data: Buffer; mimeType: string; modelId: string }
  try {
    const result = await runImageGeneration(
      {
        prompt:
          `ÜRÜN KİMLİĞİ KORUMA ÖNCELİĞİ: Üründe ŞU DEĞİŞİKLİKLER YAPILMAYACAK — rengi, şekli, ` +
          `boyutları, etiketi, logosu, ambalajı ve üzerindeki tüm yazılar birebir aynı kalacak. ` +
          `Ürünü küçültme, kadrajdan çıkarma veya kırpma; ürün ana odak ve merkezi konumda kalsın. ` +
          `Yalnızca şunu değiştir: ${prompt}. ` +
          `Profesyonel reklam fotoğrafı kalitesinde arka plan ve kompozisyon kullan. ` +
          `Görsele HİÇBİR METİN ÇİZME (metinler sonradan programatik olarak eklenecek).`,
        sourceImage,
        aspectRatio: format,
      },
      model
    )
    generated = result
  } catch (error) {
    console.error('[ai] creative image generation failed:', error)
    const isConfigError = error instanceof Error && error.name === 'AiConfigError'
    if (isConfigError) {
      return NextResponse.json(
        { error: 'Görsel üretim sağlayıcısı yapılandırılmamış. Lütfen yöneticiyle iletişime geçin.' },
        { status: 503 }
      )
    }
    const message = error instanceof Error && error.name === 'ImageProviderError'
      ? error.message
      : 'Görsel üretilemedi. Lütfen tekrar deneyin.'
    const status = error instanceof Error && error.name === 'ImageProviderError' && (error as { status?: number }).status === 429 ? 429 : 502
    return NextResponse.json({ error: message }, { status })
  }

  // Programmatic Turkish text overlay (never AI-drawn).
  let finalPng: Buffer
  try {
    const creative = await renderAdCreative(
      generated.data,
      {
        title: campaignTitle ?? 'Özel Fırsat',
        priceText: priceText ?? undefined,
        discountText: discountText ?? undefined,
        brandName: brandName ?? undefined,
      },
      format
    )
    finalPng = creative.data
  } catch (error) {
    console.error('[ai] text overlay failed:', error)
    return NextResponse.json({ error: 'Reklam metni görsel üzerine eklenemedi.' }, { status: 500 })
  }

  // Persist: private media-generated bucket + generation_jobs + generated_assets.
  const objectId = crypto.randomUUID()
  const storagePath = `${user.id}/${workspaceId}/${objectId}.png`
  const uploadRes = await fetch(
    `${supabaseUrl}/storage/v1/object/media-generated/${storagePath}`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, apikey: supabaseAnonKey, 'Content-Type': 'image/png', 'x-upsert': 'false' },
      body: new Uint8Array(finalPng),
    }
  )
  if (!uploadRes.ok) {
    return NextResponse.json({ error: 'Üretilen görsel depoya kaydedilemedi.' }, { status: 500 })
  }


  const { data: job, error: jobError } = await supabase
    .from('generation_jobs')
    .insert({
      user_id: user.id,
      workspace_id: workspaceId,
      source_media_id: sourceMediaId,
      catalog_item_id: typeof body.catalogItemId === 'string' && UUID_RE.test(body.catalogItemId) ? body.catalogItemId : null,
      job_type: 'image_generation',
      status: 'completed',
      params: { prompt, format, campaignTitle, priceText, discountText },
      provider: model.provider ?? 'gemini',
      model: model.modelId,
      attempt: 1,
    })
    .select()
    .single()
  if (jobError || !job) {
    // Best-effort cleanup so the storage doesn't keep orphaned outputs.
    void fetch(
      `${supabaseUrl}/storage/v1/object/media-generated/${storagePath}`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${accessToken}`, apikey: supabaseAnonKey },
      }
    ).catch(() => undefined)
    return NextResponse.json({ error: 'İşlem kaydı oluşturulamadı.' }, { status: 500 })
  }

  const { data: asset, error: assetError } = await supabase
    .from('generated_assets')
    .insert({
      job_id: (job as { id: string }).id,
      user_id: user.id,
      workspace_id: workspaceId,
      asset_type: 'image',
      storage_path: storagePath,
      mime_type: 'image/png',
      meta: {
        format,
        campaignTitle: campaignTitle ?? null,
        priceText: priceText ?? null,
        discountText: discountText ?? null,
        brandName: brandName ?? null,
        overlay: 'programmatic-satori-sharp',
      },
      is_approved: false,
    })
    .select()
    .single()
  if (assetError || !asset) {
    return NextResponse.json({ error: 'Görsel kaydı oluşturulamadı.' }, { status: 500 })
  }

  // Signed URL for immediate preview.
  const { data: signed } = await supabase.storage
    .from('media-generated')
    .createSignedUrl(storagePath, 3600)

  return NextResponse.json({
    asset: {
      ...asset,
      previewUrl: signed?.signedUrl ?? null,
    },
    job: { id: (job as { id: string }).id, status: 'completed', provider: model.provider ?? 'gemini', model: model.modelId },
  })
}
