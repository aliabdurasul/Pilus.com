import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import {
  mapCatalogDbError,
  safeParseJson,
  validateCatalogPayload,
} from '@/lib/catalog-validation'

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

// Resolves the calling user's single workspace (one user = one workspace).
// RLS provides a second ownership layer on top of this explicit filter.
async function resolveWorkspace(
  supabase: ReturnType<typeof createSupabaseClient>,
  userId: string
) {
  return supabase
    .from('business_workspaces')
    .select('id')
    .eq('user_id', userId)
    .single()
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const supabase = createSupabaseClient()

  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Bu işlem için giriş yapmalısınız.' }, { status: 401 })
  }

  const { data: workspace, error: workspaceError } = await resolveWorkspace(supabase, user.id)

  if (workspaceError) {
    const mapped = mapCatalogDbError(workspaceError)
    return NextResponse.json({ error: mapped.error }, { status: mapped.status })
  }

  const parsed = await safeParseJson(request)
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 })
  }

  const validated = validateCatalogPayload(parsed.data, 'update')
  if (!validated.ok) {
    return NextResponse.json({ error: validated.error }, { status: validated.status })
  }

  const { data: item, error } = await supabase
    .from('catalog_items')
    .update(validated.data)
    .eq('id', params.id)
    .eq('workspace_id', workspace.id)
    .select()
    .single()

  if (error) {
    const mapped = mapCatalogDbError(error)
    return NextResponse.json({ error: mapped.error }, { status: mapped.status })
  }

  return NextResponse.json({ item })
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  const supabase = createSupabaseClient()

  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Bu işlem için giriş yapmalısınız.' }, { status: 401 })
  }

  const { data: workspace, error: workspaceError } = await resolveWorkspace(supabase, user.id)

  if (workspaceError) {
    const mapped = mapCatalogDbError(workspaceError)
    return NextResponse.json({ error: mapped.error }, { status: mapped.status })
  }

  // .select() after delete returns the deleted row; no row → not found or not owned.
  const { data: deleted, error } = await supabase
    .from('catalog_items')
    .delete()
    .eq('id', params.id)
    .eq('workspace_id', workspace.id)
    .select('id')
    .single()

  if (error) {
    const mapped = mapCatalogDbError(error)
    return NextResponse.json({ error: mapped.error }, { status: mapped.status })
  }

  return NextResponse.json({ success: true, id: deleted.id })
}
