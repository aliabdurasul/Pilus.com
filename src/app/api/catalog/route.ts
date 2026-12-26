import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import {
  DEFAULT_CURRENCY,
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

export async function GET() {
  const supabase = createSupabaseClient()

  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Bu işlem için giriş yapmalısınız.' }, { status: 401 })
  }

  const { data: workspace, error: workspaceError } = await resolveWorkspace(supabase, user.id)

  if (workspaceError) {
    // No workspace yet → an empty catalog, not an error.
    if (workspaceError.code === 'PGRST116') {
      return NextResponse.json({ items: [] })
    }
    const mapped = mapCatalogDbError(workspaceError)
    return NextResponse.json({ error: mapped.error }, { status: mapped.status })
  }

  const { data: items, error } = await supabase
    .from('catalog_items')
    .select('*')
    .eq('workspace_id', workspace.id)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false })

  if (error) {
    const mapped = mapCatalogDbError(error)
    return NextResponse.json({ error: mapped.error }, { status: mapped.status })
  }

  return NextResponse.json({ items })
}

export async function POST(request: Request) {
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

  const validated = validateCatalogPayload(parsed.data, 'create')
  if (!validated.ok) {
    return NextResponse.json({ error: validated.error }, { status: validated.status })
  }

  const values = validated.data

  const { data: item, error } = await supabase
    .from('catalog_items')
    .insert({
      workspace_id: workspace.id,
      type: values.type!,
      name: values.name!,
      description: values.description ?? null,
      price: values.price ?? null,
      currency: values.currency ?? DEFAULT_CURRENCY,
      is_active: values.is_active ?? true,
      sort_order: values.sort_order ?? 0,
    })
    .select()
    .single()

  if (error) {
    const mapped = mapCatalogDbError(error)
    return NextResponse.json({ error: mapped.error }, { status: mapped.status })
  }

  return NextResponse.json({ item })
}
