import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { MEDIA_BUCKET, MEDIA_ERRORS } from '@/lib/media'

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

// DELETE /api/media/[id] — removes the storage object and the metadata row.
// RLS restricts the lookup to the owner's rows; a foreign id yields 404 and
// leaks nothing.
export async function DELETE(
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

  // Storage first: if it fails hard the row stays intact and can be retried.
  const { error: removeError } = await supabase.storage.from(MEDIA_BUCKET).remove([media.storage_path])
  if (removeError) {
    return NextResponse.json(
      { error: 'Dosya depodan silinemedi. Lütfen tekrar deneyin.' },
      { status: 500 }
    )
  }

  const { error: deleteError } = await supabase
    .from('media_files')
    .delete()
    .eq('id', media.id)

  if (deleteError) {
    return NextResponse.json(
      { error: 'Medya kaydı silinemedi. Lütfen tekrar deneyin.' },
      { status: 500 }
    )
  }

  return NextResponse.json({ ok: true })
}
