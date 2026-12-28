import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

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

// GET /api/ai/assets — the user's generated assets (images with signed
// preview URLs + text assets) for the Content Library.
export async function GET(request: Request) {
  const supabase = createSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Bu işlem için giriş yapmalısınız.' }, { status: 401 })
  }

  const params = new URL(request.url).searchParams
  const limitRaw = Number(params.get('limit') ?? '30')
  const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(Math.trunc(limitRaw), 1), 60) : 30

  const { data: assets, error } = await supabase
    .from('generated_assets')
    .select('id, job_id, asset_type, content, storage_path, mime_type, meta, is_approved, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) {
    return NextResponse.json({ error: 'İçerikler yüklenemedi.' }, { status: 500 })
  }

  // Signed URLs for image assets.
  const imageAssets = (assets ?? []).filter((a) => a.asset_type === 'image' && a.storage_path)
  const signed = new Map<string, string>()
  if (imageAssets.length > 0) {
    const { data: urls } = await supabase.storage
      .from('media-generated')
      .createSignedUrls(
        imageAssets.map((a) => a.storage_path!),
        3600
      )
    for (const u of urls ?? []) {
      if (u.signedUrl) signed.set(u.path ?? '', u.signedUrl)
    }
  }

  return NextResponse.json({
    assets: (assets ?? []).map((a) => ({
      ...a,
      previewUrl: a.asset_type === 'image' ? (signed.get(a.storage_path!) ?? null) : null,
    })),
  })
}
