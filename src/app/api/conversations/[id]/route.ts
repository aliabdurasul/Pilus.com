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

interface MessageRow {
  id: string
  role: 'user' | 'assistant'
  text: string
  media_ids: string[]
  catalog_item_id: string | null
  generation_job_id: string | null
  created_at: string
}

// GET /api/conversations/[id] — conversation + messages with hydrated media
// previews and generated asset preview URLs.
export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const supabase = createSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Bu işlem için giriş yapmalısınız.' }, { status: 401 })
  }

  const { data: conversation } = await supabase
    .from('conversations')
    .select('*')
    .eq('id', params.id)
    .eq('user_id', user.id)
    .maybeSingle()
  if (!conversation) {
    return NextResponse.json({ error: 'Görüşme bulunamadı veya size ait değil.' }, { status: 404 })
  }

  const { data: messages } = await supabase
    .from('conversation_messages')
    .select('id, role, text, media_ids, catalog_item_id, generation_job_id, created_at')
    .eq('conversation_id', conversation.id)
    .order('created_at', { ascending: true })

  const messageRows = (messages ?? []) as MessageRow[]

  // Hydrate media previews (thumbnails for user messages).
  const mediaIds = Array.from(new Set(messageRows.flatMap((m) => (m.media_ids as string[]) ?? [])))
  let mediaPreviews: Array<{ id: string; previewUrl: string; filename: string }> = []
  if (mediaIds.length > 0) {
    const { data: mediaRows } = await supabase
      .from('media_files')
      .select('id, storage_path, original_filename, mime_type')
      .in('id', mediaIds)
      .eq('user_id', user.id)
    for (const row of mediaRows ?? []) {
      const { data: signed } = await supabase.storage
        .from('media')
        .createSignedUrl(row.storage_path, 3600)
      if (signed) {
        mediaPreviews.push({ id: row.id, previewUrl: signed.signedUrl, filename: row.original_filename })
      }
    }
  }

  // Hydrate generated asset previews for assistant messages.
  const jobIds = Array.from(new Set(messageRows.map((m) => m.generation_job_id).filter(Boolean))) as string[]
  const assetPreviews: Array<{ job_id: string; asset_id: string; previewUrl: string; format: string | null }> = []
  if (jobIds.length > 0) {
    const { data: jobs } = await supabase
      .from('generation_jobs')
      .select('id')
      .in('id', jobIds)
      .eq('user_id', user.id)
    const { data: assets } = await supabase
      .from('generated_assets')
      .select('id, job_id, storage_path, mime_type, meta')
      .in('job_id', jobIds)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
    for (const asset of assets ?? []) {
      if (!asset.storage_path) continue
      const { data: signed } = await supabase.storage
        .from('media-generated')
        .createSignedUrl(asset.storage_path, 3600)
      if (signed) {
        assetPreviews.push({
          job_id: asset.job_id,
          asset_id: asset.id,
          previewUrl: signed.signedUrl,
          format: (asset.meta as { format?: string } | null)?.format ?? null,
        })
      }
    }
  }

  return NextResponse.json({ conversation, messages: messageRows, media: mediaPreviews, assets: assetPreviews })
}

// PATCH /api/conversations/[id] — rename.
export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const supabase = createSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Bu işlem için giriş yapmalısınız.' }, { status: 401 })
  }

  const body = await request.json().catch(() => null)
  const title = body && typeof body === 'object' && typeof (body as Record<string, unknown>).title === 'string'
    ? (body as Record<string, string>).title.replace(/\s+/g, ' ').trim().slice(0, 120)
    : ''
  if (!title) {
    return NextResponse.json({ error: 'Geçerli bir başlık gerekli.' }, { status: 400 })
  }

  const { data: conversation, error } = await supabase
    .from('conversations')
    .update({ title })
    .eq('id', params.id)
    .eq('user_id', user.id)
    .select()
    .maybeSingle()

  if (error || !conversation) {
    return NextResponse.json({ error: 'Görüşme bulunamadı veya güncellenemedi.' }, { status: 404 })
  }
  return NextResponse.json({ conversation })
}

// DELETE /api/conversations/[id] — deletes the conversation and its messages
// (FK cascade). Generated assets and jobs are kept (they are independent
// records owned by the user).
export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const supabase = createSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Bu işlem için giriş yapmalısınız.' }, { status: 401 })
  }

  const { error } = await supabase
    .from('conversations')
    .delete()
    .eq('id', params.id)
    .eq('user_id', user.id)

  if (error) {
    return NextResponse.json({ error: 'Görüşme silinemedi.' }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
