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

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// POST /api/conversations/[id]/messages
// Appends a message (role user|assistant) to the conversation and touches
// the conversation's updated_at. Attachments and job references are stored
// as jsonb/uuid references — never duplicated content.
export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  const supabase = createSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Bu işlem için giriş yapmalısınız.' }, { status: 401 })
  }

  const body = await request.json().catch(() => null)
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Geçersiz istek gövdesi.' }, { status: 400 })
  }

  const role = (body as Record<string, unknown>).role
  if (role !== 'user' && role !== 'assistant') {
    return NextResponse.json({ error: 'role "user" veya "assistant" olmalı.' }, { status: 400 })
  }

  const text = typeof (body as Record<string, unknown>).text === 'string'
    ? ((body as Record<string, string>).text.trim().slice(0, 8000))
    : ''
  if (!text) {
    return NextResponse.json({ error: 'Mesaj metni zorunlu.' }, { status: 400 })
  }

  const { data: conversation } = await supabase
    .from('conversations')
    .select('id, workspace_id')
    .eq('id', params.id)
    .eq('user_id', user.id)
    .maybeSingle()
  if (!conversation) {
    return NextResponse.json({ error: 'Görüşme bulunamadı veya size ait değil.' }, { status: 404 })
  }

  const catalogItemId = typeof (body as Record<string, unknown>).catalogItemId === 'string'
    && UUID_RE.test((body as Record<string, string>).catalogItemId)
    ? (body as Record<string, string>).catalogItemId
    : null
  const generationJobId = typeof (body as Record<string, unknown>).generationJobId === 'string'
    && UUID_RE.test((body as Record<string, string>).generationJobId)
    ? (body as Record<string, string>).generationJobId
    : null
  const mediaIds = Array.isArray((body as Record<string, unknown>).mediaIds)
    ? ((body as Record<string, unknown>).mediaIds as unknown[]).filter(
        (id): id is string => typeof id === 'string' && UUID_RE.test(id)
      )
    : []

  const { data: message, error } = await supabase
    .from('conversation_messages')
    .insert({
      conversation_id: conversation.id,
      user_id: user.id,
      role,
      text,
      media_ids: mediaIds,
      catalog_item_id: catalogItemId,
      generation_job_id: generationJobId,
    })
    .select()
    .single()

  if (error || !message) {
    return NextResponse.json({ error: 'Mesaj kaydedilemedi.' }, { status: 500 })
  }

  await supabase
    .from('conversations')
    .update({ updated_at: new Date().toISOString() })
    .eq('id', conversation.id)

  return NextResponse.json({ message })
}
