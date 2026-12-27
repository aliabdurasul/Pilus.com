import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { buildBusinessContext } from '@/lib/ai/business-context'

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

const MAX_FIELD_LENGTH = 2000

function sanitizeField(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.replace(/\s+/g, ' ').trim()
  return trimmed === '' ? null : trimmed.slice(0, MAX_FIELD_LENGTH)
}

// GET /api/business-profile?workspaceId=<uuid>
// Returns the Business Intelligence profile plus what is missing.
// Without workspaceId, falls back to the user's first workspace (one-workspace rule).
export async function GET(request: Request) {
  const supabase = createSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Bu işlem için giriş yapmalısınız.' }, { status: 401 })
  }

  const requestedId = new URL(request.url).searchParams.get('workspaceId') ?? ''
  let workspaceId: string | null = null

  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(requestedId)) {
    const { data: workspace } = await supabase
      .from('business_workspaces')
      .select('id')
      .eq('id', requestedId)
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

  const { data: profile } = await supabase
    .from('business_profiles')
    .select('target_audience, location, highlights, active_campaigns, updated_at')
    .eq('workspace_id', workspaceId)
    .eq('user_id', user.id)
    .maybeSingle()

  // Marketing summary for the Agent screen (deterministic BI aggregation).
  let summary = null
  try {
    const context = await buildBusinessContext(supabase, user.id, workspaceId)
    summary = {
      workspaceName: context.workspace.name,
      sector: context.workspace.sector,
      brandVoice: context.workspace.brandVoice,
      catalogCount: context.catalog.filter((c) => c.isActive).length,
      mediaCount: context.mediaCount,
      approvedContentCount: context.approvedContentCount,
      missingInfo: context.missingInfo,
    }
  } catch {
    summary = null
  }

  return NextResponse.json({
    profile: profile
      ? {
          targetAudience: profile.target_audience,
          location: profile.location,
          highlights: profile.highlights,
          activeCampaigns: profile.active_campaigns,
          updatedAt: profile.updated_at,
        }
      : null,
    summary,
  })
}

// PUT /api/business-profile — upserts the BI profile for a workspace.
export async function PUT(request: Request) {
  const supabase = createSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Bu işlem için giriş yapmalısınız.' }, { status: 401 })
  }

  const body = await request.json().catch(() => null)
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Geçersiz istek gövdesi.' }, { status: 400 })
  }

  const workspaceId = typeof body.workspaceId === 'string' ? body.workspaceId : ''
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(workspaceId)) {
    return NextResponse.json({ error: 'Geçerli bir işletme belirtilmeli.' }, { status: 400 })
  }

  const { data: workspace } = await supabase
    .from('business_workspaces')
    .select('id')
    .eq('id', workspaceId)
    .eq('user_id', user.id)
    .maybeSingle()
  if (!workspace) {
    return NextResponse.json({ error: 'İşletme bulunamadı veya size ait değil.' }, { status: 403 })
  }

  const values = {
    user_id: user.id,
    workspace_id: workspaceId,
    target_audience: sanitizeField(body.targetAudience),
    location: sanitizeField(body.location),
    highlights: sanitizeField(body.highlights),
    active_campaigns: sanitizeField(body.activeCampaigns),
    updated_at: new Date().toISOString(),
  }

  const { data: profile, error } = await supabase
    .from('business_profiles')
    .upsert(values, { onConflict: 'workspace_id' })
    .select()
    .single()

  if (error || !profile) {
    return NextResponse.json({ error: 'İşletme profili kaydedilemedi.' }, { status: 500 })
  }

  return NextResponse.json({
    profile: {
      targetAudience: profile.target_audience,
      location: profile.location,
      highlights: profile.highlights,
      activeCampaigns: profile.active_campaigns,
      updatedAt: profile.updated_at,
    },
  })
}
