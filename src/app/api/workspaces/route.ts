import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import {
  mapWorkspaceDbError,
  safeParseJson,
  validateWorkspacePayload,
} from '@/lib/workspace-validation'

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

export async function GET() {
  const supabase = createSupabaseClient()

  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Bu işlem için giriş yapmalısınız.' }, { status: 401 })
  }

  const { data: workspaces, error } = await supabase
    .from('business_workspaces')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    const mapped = mapWorkspaceDbError(error)
    return NextResponse.json({ error: mapped.error }, { status: mapped.status })
  }

  return NextResponse.json({ workspaces })
}

export async function POST(request: Request) {
  const supabase = createSupabaseClient()

  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Bu işlem için giriş yapmalısınız.' }, { status: 401 })
  }

  const parsed = await safeParseJson(request)
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 })
  }

  const validated = validateWorkspacePayload(parsed.data, 'create')
  if (!validated.ok) {
    return NextResponse.json({ error: validated.error }, { status: validated.status })
  }

  const values = validated.data

  const { data: workspace, error } = await supabase
    .from('business_workspaces')
    .insert({
      user_id: user.id,
      name: values.name!,
      sector: values.sector!,
      description: values.description ?? '',
      brand_name: values.brand_name ?? values.name!,
      brand_color: values.brand_color ?? '#D47A3A',
      brand_voice: values.brand_voice ?? 'friendly',
    })
    .select()
    .single()

  if (error) {
    const mapped = mapWorkspaceDbError(error)
    return NextResponse.json({ error: mapped.error }, { status: mapped.status })
  }

  return NextResponse.json({ workspace })
}
