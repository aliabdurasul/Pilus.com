import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { config } from '@/lib/config'
import {
  MEDIA_BUCKET,
  MEDIA_ERRORS,
  MEDIA_SIGNED_URL_TTL,
  detectMediaTypeFromBytes,
  isValidStoragePath,
  sanitizeFilename,
  validateMediaFile,
  type MediaRecord,
} from '@/lib/media'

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

// GET /api/media?limit=12 — list the signed-in user's media with short-lived
// signed URLs for previews. RLS restricts rows to the owner.
export async function GET(request: Request) {
  const supabase = createSupabaseClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Bu işlem için giriş yapmalısınız.' }, { status: 401 })
  }

  const limitParam = Number(new URL(request.url).searchParams.get('limit') ?? '12')
  const limit = Number.isFinite(limitParam) ? Math.min(Math.max(Math.trunc(limitParam), 1), 24) : 12

  const { data: items, error } = await supabase
    .from('media_files')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) {
    return NextResponse.json(
      { error: 'Medya kayıtları yüklenemedi. Lütfen tekrar deneyin.' },
      { status: 500 }
    )
  }

  const media = (items ?? []) as MediaRecord[]

  let signedUrls: Record<string, string> = {}
  if (media.length > 0) {
    const { data: signed } = await supabase.storage
      .from(MEDIA_BUCKET)
      .createSignedUrls(
        media.map((item) => item.storage_path),
        MEDIA_SIGNED_URL_TTL
      )
    signedUrls = Object.fromEntries(
      (signed ?? []).filter((entry) => entry.signedUrl).map((entry) => [entry.path, entry.signedUrl!])
    )
  }

  return NextResponse.json({
    media: media.map((item) => ({ ...item, previewUrl: signedUrls[item.storage_path] ?? null })),
  })
}

// POST /api/media — registers metadata for a file the browser uploaded
// directly to Storage (Vercel's request body limit rules out proxying large
// videos through the API). The server never trusts the client: it re-reads
// the stored object's magic bytes and size before writing the record.
export async function POST(request: Request) {
  const supabase = createSupabaseClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Bu işlem için giriş yapmalısınız.' }, { status: 401 })
  }

  const body = await request.json().catch(() => null)
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Geçersiz istek gövdesi.' }, { status: 400 })
  }

  const storagePath = typeof body.storagePath === 'string' ? body.storagePath : ''
  const originalFilename = typeof body.originalFilename === 'string' ? body.originalFilename : ''
  const fileSize = typeof body.fileSize === 'number' ? body.fileSize : NaN
  const claimedMimeType = typeof body.mimeType === 'string' ? body.mimeType : ''

  // Path must be exactly <user_id>/<workspace_id>/<uuid>.<ext> and owned by
  // the requesting user — anything else is rejected before any IO.
  if (!isValidStoragePath(storagePath, user.id)) {
    return NextResponse.json({ error: 'Geçersiz dosya konumu.' }, { status: 400 })
  }
  if (!Number.isInteger(fileSize) || fileSize <= 0) {
    return NextResponse.json({ error: MEDIA_ERRORS.empty }, { status: 400 })
  }

  const workspaceId = storagePath.split('/')[1]
  const { data: workspace } = await supabase
    .from('business_workspaces')
    .select('id')
    .eq('id', workspaceId)
    .eq('user_id', user.id)
    .maybeSingle()

  if (!workspace) {
    return NextResponse.json(
      { error: 'İşletme bulunamadı veya bu işletmeye erişim izniniz yok.' },
      { status: 403 }
    )
  }

  const { data: { session } } = await supabase.auth.getSession()
  const accessToken = session?.access_token
  if (!accessToken) {
    return NextResponse.json({ error: 'Oturum doğrulanamadı. Lütfen tekrar giriş yapın.' }, { status: 401 })
  }

  // Read the first 32 bytes of the stored object to detect its real type and
  // total size (Content-Range). This is the server-side validation step.
  const objectResponse = await fetch(
    `${config.supabase.url}/storage/v1/object/${MEDIA_BUCKET}/${storagePath}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        apikey: config.supabase.anonKey,
        Range: 'bytes=0-31',
      },
    }
  )

  if (objectResponse.status === 404) {
    return NextResponse.json({ error: MEDIA_ERRORS.storageMissing }, { status: 400 })
  }
  if (objectResponse.status === 401 || objectResponse.status === 403) {
    return NextResponse.json({ error: 'Depoya erişim reddedildi. Lütfen tekrar giriş yapın.' }, { status: 401 })
  }
  if (!objectResponse.ok) {
    return NextResponse.json({ error: MEDIA_ERRORS.uploadFailed }, { status: 502 })
  }

  const headBytes = new Uint8Array(await objectResponse.arrayBuffer())
  const detected = detectMediaTypeFromBytes(headBytes)

  const contentRange = objectResponse.headers.get('content-range') ?? ''
  const totalSize = Number(contentRange.split('/')[1] ?? NaN)
  if (!Number.isFinite(totalSize) || totalSize <= 0) {
    return NextResponse.json({ error: 'Dosya boyutu doğrulanamadı. Lütfen tekrar yükleyin.' }, { status: 400 })
  }
  if (Number.isInteger(fileSize) && fileSize !== totalSize) {
    return NextResponse.json({ error: 'Dosya boyutu eşleşmiyor. Lütfen tekrar yükleyin.' }, { status: 400 })
  }

  const sizeCheck = validateMediaFile(totalSize, detected)
  if (!sizeCheck.ok) {
    // Unsupported types are a client error (415), size violations are 413.
    const status = !detected ? 415 : 413
    return NextResponse.json({ error: sizeCheck.error }, { status })
  }

  // If the client claims a different type than the actual bytes, trust the bytes.
  if (claimedMimeType && claimedMimeType !== detected!.mimeType) {
    return NextResponse.json({ error: MEDIA_ERRORS.typeMismatch }, { status: 415 })
  }

  const { data: media, error: insertError } = await supabase
    .from('media_files')
    .insert({
      user_id: user.id,
      workspace_id: workspaceId,
      storage_path: storagePath,
      original_filename: sanitizeFilename(originalFilename),
      mime_type: detected!.mimeType,
      file_size: totalSize,
      media_type: detected!.mediaType,
      upload_status: 'uploaded',
    })
    .select()
    .single()

  if (insertError || !media) {
    return NextResponse.json(
      { error: 'Medya kaydı oluşturulamadı. Lütfen tekrar deneyin.' },
      { status: 500 }
    )
  }

  return NextResponse.json({ media })
}
