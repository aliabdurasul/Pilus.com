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

// POST /api/ai/recommendations/[id]/accept
// Accepts a recommendation and creates a marketing task in 'proposed' state —
// the user still explicitly approves execution afterwards.
export async function POST(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const supabase = createSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Bu işlem için giriş yapmalısınız.' }, { status: 401 })
  }

  const { data: recommendation } = await supabase
    .from('marketing_recommendations')
    .select('*')
    .eq('id', params.id)
    .eq('user_id', user.id)
    .maybeSingle()

  if (!recommendation) {
    return NextResponse.json({ error: 'Öneri bulunamadı veya size ait değil.' }, { status: 404 })
  }
  if (recommendation.status !== 'new') {
    return NextResponse.json({ error: 'Bu öneri daha önce işlendi.' }, { status: 409 })
  }

  // Resolve the referenced catalog item (by name) when it exists.
  let catalogItemId: string | null = null
  if (recommendation.related_catalog_item_name) {
    const { data: item } = await supabase
      .from('catalog_items')
      .select('id')
      .eq('workspace_id', recommendation.workspace_id)
      .ilike('name', recommendation.related_catalog_item_name)
      .maybeSingle()
    catalogItemId = item?.id ?? null
  }

  const { data: task, error } = await supabase
    .from('marketing_tasks')
    .insert({
      user_id: user.id,
      workspace_id: recommendation.workspace_id,
      recommendation_id: recommendation.id,
      catalog_item_id: catalogItemId,
      title: recommendation.title,
      objective: recommendation.objective,
      content_type: recommendation.content_type,
      target_audience: recommendation.target_audience,
      required_media: recommendation.required_media,
      expected_output: recommendation.expected_output,
      missing_info: recommendation.missing_info,
      status: 'proposed',
    })
    .select()
    .single()

  if (error || !task) {
    return NextResponse.json({ error: 'Görev oluşturulamadı.' }, { status: 500 })
  }

  await supabase
    .from('marketing_recommendations')
    .update({ status: 'accepted' })
    .eq('id', recommendation.id)

  return NextResponse.json({ task })
}
