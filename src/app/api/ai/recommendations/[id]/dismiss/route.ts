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

// POST /api/ai/recommendations/[id]/dismiss — user declines the suggestion.
export async function POST(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const supabase = createSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Bu işlem için giriş yapmalısınız.' }, { status: 401 })
  }

  const { data: recommendation, error } = await supabase
    .from('marketing_recommendations')
    .update({ status: 'dismissed' })
    .eq('id', params.id)
    .eq('user_id', user.id)
    .eq('status', 'new')
    .select()
    .maybeSingle()

  if (error) {
    return NextResponse.json({ error: 'Öneri güncellenemedi.' }, { status: 500 })
  }
  if (!recommendation) {
    return NextResponse.json({ error: 'Öneri bulunamadı veya daha önce işlendi.' }, { status: 404 })
  }

  return NextResponse.json({ ok: true })
}
