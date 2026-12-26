import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { MEDIA_BUCKET, MEDIA_ERRORS, MEDIA_SIGNED_URL_TTL } from '@/lib/media'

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

// GET /api/media/[id]/file — controlled access to a private media object.
// Returns a short-lived signed URL after an ownership-checked lookup;
// no public URLs are ever produced for the media bucket.
export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const supabase = createSupabaseClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Bu işlem için giriş yapmalısınız.' }, { status: 401 })
  }

  const { data: media } = await supabase
    .from('media_files')
    .select('id, storage_path')
    .eq('id', params.id)
    .eq('user_id', user.id)
    .maybeSingle()

  if (!media) {
    return NextResponse.json({ error: MEDIA_ERRORS.notFound }, { status: 404 })
  }

  const { data: signed, error } = await supabase.storage
    .from(MEDIA_BUCKET)
    .createSignedUrl(media.storage_path, MEDIA_SIGNED_URL_TTL)

  if (error || !signed) {
    return NextResponse.json(
      { error: 'Dosya bağlantısı oluşturulamadı. Lütfen tekrar deneyin.' },
      { status: 500 }
    )
  }

  return NextResponse.json({ signedUrl: signed.signedUrl, expiresIn: MEDIA_SIGNED_URL_TTL })
}
