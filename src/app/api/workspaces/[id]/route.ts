import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import {
  extractLogoStoragePath,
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

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  const supabase = createSupabaseClient()

  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Bu işlem için giriş yapmalısınız.' }, { status: 401 })
  }

  const { data: workspace, error } = await supabase
    .from('business_workspaces')
    .select('*')
    .eq('id', params.id)
    .eq('user_id', user.id)
    .single()

  if (error) {
    const mapped = mapWorkspaceDbError(error)
    return NextResponse.json({ error: mapped.error }, { status: mapped.status })
  }

  return NextResponse.json({ workspace })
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

  const parsed = await safeParseJson(request)
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 })
  }

  const validated = validateWorkspacePayload(parsed.data, 'update')
  if (!validated.ok) {
    return NextResponse.json({ error: validated.error }, { status: validated.status })
  }

  const { data: workspace, error } = await supabase
    .from('business_workspaces')
    .update(validated.data)
    .eq('id', params.id)
    .eq('user_id', user.id)
    .select()
    .single()

  if (error) {
    const mapped = mapWorkspaceDbError(error)
    return NextResponse.json({ error: mapped.error }, { status: mapped.status })
  }

  return NextResponse.json({ workspace })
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

  const { data: existing, error: fetchError } = await supabase
    .from('business_workspaces')
    .select('logo_url')
    .eq('id', params.id)
    .eq('user_id', user.id)
    .single()

  if (fetchError || !existing) {
    return NextResponse.json({ error: 'İşletme bulunamadı.' }, { status: 404 })
  }

  const { error: deleteError } = await supabase
    .from('business_workspaces')
    .delete()
    .eq('id', params.id)
    .eq('user_id', user.id)

  if (deleteError) {
    const mapped = mapWorkspaceDbError(deleteError)
    return NextResponse.json({ error: mapped.error }, { status: mapped.status })
  }

  // DB ile Storage arasında dağıtık transaction yok: işletme silindi, logo dosyası
  // için temizlik en iyi çaba ile yapılır. Başarısız olursa açık uyarı ile bildirilir.
  let warning: string | undefined
  const logoPath = extractLogoStoragePath(
    existing.logo_url,
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? '',
    user.id
  )

  if (logoPath) {
    const { error: storageError } = await supabase.storage
      .from('business-logos')
      .remove([logoPath])

    if (storageError) {
      console.error('[workspace-api] logo storage cleanup failed after workspace delete:', storageError)
      warning = 'İşletme silindi ancak logo dosyası depolamadan kaldırılamadı.'
    }
  }

  return NextResponse.json(warning ? { success: true, warning } : { success: true })
}
