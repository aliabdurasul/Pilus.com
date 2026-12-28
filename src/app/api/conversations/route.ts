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

// GET /api/conversations — the user's conversations (newest first).
export async function GET() {
  const supabase = createSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Bu işlem için giriş yapmalısınız.' }, { status: 401 })
  }

  const { data, error } = await supabase
    .from('conversations')
    .select('id, workspace_id, title, created_at, updated_at')
    .order('updated_at', { ascending: false })
    .limit(50)

  if (error) {
    return NextResponse.json({ error: 'Görüşmeler yüklenemedi.' }, { status: 500 })
  }
  return NextResponse.json({ conversations: data ?? [] })
}

// POST /api/conversations — creates a conversation (title optional; defaults
// to 'Yeni görüşme' and is refined from the first user message client-side
// via PATCH).
export async function POST(request: Request) {
  const supabase = createSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Bu işlem için giriş yapmalısınız.' }, { status: 401 })
  }

  const body = await request.json().catch(() => null)
  const workspaceId =
    body && typeof body === 'object' && typeof (body as Record<string, unknown>).workspaceId === 'string'
      ? (body as Record<string, string>).workspaceId
      : null

  let resolvedWorkspaceId: string | null = null
  if (workspaceId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(workspaceId)) {
    const { data: workspace } = await supabase
      .from('business_workspaces')
      .select('id')
      .eq('id', workspaceId)
      .eq('user_id', user.id)
      .maybeSingle()
    if (!workspace) {
      return NextResponse.json({ error: 'İşletme bulunamadı veya size ait değil.' }, { status: 403 })
    }
    resolvedWorkspaceId = (workspace as { id: string }).id
  } else {
    const { data: workspaces } = await supabase
      .from('business_workspaces')
      .select('id')
      .order('created_at', { ascending: true })
      .limit(1)
    resolvedWorkspaceId = workspaces?.[0]?.id ?? null
  }

  if (!resolvedWorkspaceId) {
    return NextResponse.json({ error: 'İşletme bulunamadı. Lütfen önce işletmenizi oluşturun.' }, { status: 400 })
  }

  const { data: conversation, error } = await supabase
    .from('conversations')
    .insert({ user_id: user.id, workspace_id: resolvedWorkspaceId, title: 'Yeni görüşme' })
    .select()
    .single()

  if (error || !conversation) {
    return NextResponse.json({ error: 'Görüşme oluşturulamadı.' }, { status: 500 })
  }
  return NextResponse.json({ conversation })
}
