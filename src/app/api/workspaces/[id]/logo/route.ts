import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import {
  ALLOWED_LOGO_MIME_TYPES,
  MAX_LOGO_SIZE_BYTES,
  extractLogoStoragePath,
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

// File extension derived from the validated MIME type (never from the user-provided filename)
const EXT_BY_MIME: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
}

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  const supabase = createSupabaseClient()

  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Bu işlem için giriş yapmalısınız.' }, { status: 401 })
  }

  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return NextResponse.json({ error: 'Geçersiz form verisi.' }, { status: 400 })
  }

  const file = formData.get('logo') as File | null

  if (!file) {
    return NextResponse.json({ error: 'Logo dosyası gerekli.' }, { status: 400 })
  }

  // Validate file type — must match the Storage bucket allowlist exactly
  if (!(ALLOWED_LOGO_MIME_TYPES as readonly string[]).includes(file.type)) {
    return NextResponse.json(
      { error: 'Desteklenmeyen dosya türü. Yalnızca PNG, JPEG, WebP ve GIF yüklenebilir.' },
      { status: 400 }
    )
  }

  // Validate file size (max 5MB)
  if (file.size > MAX_LOGO_SIZE_BYTES) {
    return NextResponse.json({ error: 'Dosya çok büyük. En fazla 5 MB yüklenebilir.' }, { status: 400 })
  }

  // Ownership check BEFORE any upload (previously a logo could be stored for a
  // nonexistent / not-owned workspace, leaving an orphaned file)
  const { data: existing, error: fetchError } = await supabase
    .from('business_workspaces')
    .select('logo_url')
    .eq('id', params.id)
    .eq('user_id', user.id)
    .single()

  if (fetchError || !existing) {
    return NextResponse.json({ error: 'İşletme bulunamadı.' }, { status: 404 })
  }

  // Path of the previous logo (only if it is a deletable object of this user)
  const previousLogoPath = extractLogoStoragePath(
    existing.logo_url,
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? '',
    user.id
  )

  const fileExt = EXT_BY_MIME[file.type] ?? 'png'
  const fileName = `${user.id}/${Date.now()}.${fileExt}`

  const { error: uploadError } = await supabase.storage
    .from('business-logos')
    .upload(fileName, file, {
      cacheControl: '3600',
      upsert: false,
    })

  if (uploadError) {
    console.error('[workspace-api] logo upload failed:', uploadError)
    return NextResponse.json({ error: 'Logo yüklenemedi. Lütfen tekrar deneyin.' }, { status: 400 })
  }

  const { data: publicUrlData } = supabase.storage
    .from('business-logos')
    .getPublicUrl(fileName)

  const { error: updateError } = await supabase
    .from('business_workspaces')
    .update({ logo_url: publicUrlData.publicUrl })
    .eq('id', params.id)
    .eq('user_id', user.id)

  if (updateError) {
    // Dağıtık transaction yok: DB güncellemesi başarısızsa yeni yüklenen dosya
    // yetim kalmasın diye geri temizlenir.
    const { error: cleanupError } = await supabase.storage
      .from('business-logos')
      .remove([fileName])
    if (cleanupError) {
      console.error('[workspace-api] uploaded logo cleanup failed:', cleanupError)
    }
    return NextResponse.json({ error: 'İşletme güncellenemedi. Lütfen tekrar deneyin.' }, { status: 500 })
  }

  // Eski logo temizliği en iyi çaba ile yapılır; başarısız olursa açık uyarı ile bildirilir.
  let warning: string | undefined
  if (previousLogoPath) {
    const { error: oldRemoveError } = await supabase.storage
      .from('business-logos')
      .remove([previousLogoPath])
    if (oldRemoveError) {
      console.error('[workspace-api] old logo cleanup failed:', oldRemoveError)
      warning = 'Logo güncellendi ancak eski logo dosyası depolamadan kaldırılamadı.'
    }
  }

  return NextResponse.json(
    warning ? { logoUrl: publicUrlData.publicUrl, warning } : { logoUrl: publicUrlData.publicUrl }
  )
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

  const logoPath = extractLogoStoragePath(
    existing.logo_url,
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? '',
    user.id
  )

  if (!logoPath) {
    return NextResponse.json({ error: 'Bu işletmenin silinebilir bir logosu yok.' }, { status: 404 })
  }

  // Önce depolama: hata olursa DB kaydı dokunulmadan kalır (tutarlı ve tekrar denenebilir).
  const { error: storageError } = await supabase.storage
    .from('business-logos')
    .remove([logoPath])

  if (storageError) {
    console.error('[workspace-api] logo storage delete failed:', storageError)
    return NextResponse.json(
      { error: 'Logo depolamadan silinemedi. Lütfen tekrar deneyin.' },
      { status: 500 }
    )
  }

  const { error: updateError } = await supabase
    .from('business_workspaces')
    .update({ logo_url: null })
    .eq('id', params.id)
    .eq('user_id', user.id)

  if (updateError) {
    console.error('[workspace-api] logo_url reset failed after storage delete:', updateError)
    return NextResponse.json(
      { error: 'Logo depolamadan silindi ancak işletme kaydı güncellenemedi. Lütfen tekrar deneyin.' },
      { status: 500 }
    )
  }

  return NextResponse.json({ success: true })
}
