// Shared media validation for browser and server (pure functions only).
// Limits and rules are the single source of truth for the composer UI and
// the /api/media routes.

export const MEDIA_BUCKET = 'media'

// Supabase Storage signed URL lifetime for previews (seconds).
export const MEDIA_SIGNED_URL_TTL = 300

export const MEDIA_LIMITS = {
  image: { maxBytes: 10 * 1024 * 1024 }, // 10 MB
  video: { maxBytes: 50 * 1024 * 1024 }, // 50 MB
} as const

export const MEDIA_ACCEPT = [
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.mp4',
  '.mov',
  'image/jpeg',
  'image/png',
  'image/webp',
  'video/mp4',
  'video/quicktime',
].join(',')

export type MediaMimeType =
  | 'image/jpeg'
  | 'image/png'
  | 'image/webp'
  | 'video/mp4'
  | 'video/quicktime'

export type MediaType = 'image' | 'video'

export type DetectedMedia = {
  mimeType: MediaMimeType
  mediaType: MediaType
  extension: 'jpg' | 'png' | 'webp' | 'mp4' | 'mov'
}

export const MEDIA_MIME_TO_EXTENSION: Record<MediaMimeType, DetectedMedia['extension']> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'video/mp4': 'mp4',
  'video/quicktime': 'mov',
}

export const MEDIA_EXTENSION_TO_MIME: Record<string, MediaMimeType> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  mp4: 'video/mp4',
  mov: 'video/quicktime',
}

// Turkish validation messages, shared by UI and API responses.
export const MEDIA_ERRORS = {
  empty: 'Dosya boş olamaz.',
  unsupported: 'Desteklenmeyen dosya türü. Lütfen JPEG, PNG veya WebP görsel; MP4 veya MOV video yükleyin.',
  imageTooLarge: 'Görsel dosyaları en fazla 10 MB olabilir.',
  videoTooLarge: 'Video dosyaları en fazla 50 MB olabilir.',
  typeMismatch: 'Dosya türü doğrulanamadı. Lütfen dosyayı tekrar yükleyin.',
  notFound: 'Medya bulunamadı veya bu dosyaya erişim izniniz yok.',
  storageMissing: 'Dosya depoda bulunamadı. Lütfen tekrar yükleyin.',
  uploadFailed: 'Yükleme başarısız oldu. Lütfen tekrar deneyin.',
} as const

function ascii(bytes: Uint8Array, start: number, end: number): string {
  let out = ''
  for (let i = start; i < end; i += 1) out += String.fromCharCode(bytes[i])
  return out
}

function matches(bytes: Uint8Array, signature: number[], offset = 0): boolean {
  if (bytes.length < offset + signature.length) return false
  return signature.every((byte, i) => bytes[offset + i] === byte)
}

// MP4/MOV families share the ISO base media "ftyp" box; the major brand at
// bytes 8-12 tells them apart. The pattern covers common MP4 brands
// (isom, iso2, mp41, mp42, avc1, dash...) plus QuickTime ("qt  ").
const MP4_BRAND_PATTERN = /^(iso[0-9a-z]|mp[0-9][0-9]|avc1|m4v|dash|msdh|mj2s|mfs)/i
const MOV_BRAND_PATTERN = /^qt/i

/**
 * Detects the real file type from magic bytes — never from the extension.
 * Returns null when the bytes do not match an allowed media type.
 */
export function detectMediaTypeFromBytes(bytes: Uint8Array): DetectedMedia | null {
  if (bytes.length === 0) return null

  // JPEG: FF D8 FF
  if (matches(bytes, [0xff, 0xd8, 0xff])) {
    return { mimeType: 'image/jpeg', mediaType: 'image', extension: 'jpg' }
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (matches(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return { mimeType: 'image/png', mediaType: 'image', extension: 'png' }
  }

  // WebP: "RIFF"...."WEBP"
  if (bytes.length >= 12 && ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 12) === 'WEBP') {
    return { mimeType: 'image/webp', mediaType: 'image', extension: 'webp' }
  }

  // MP4/MOV: "....ftyp" at offset 4
  if (bytes.length >= 12 && ascii(bytes, 4, 8) === 'ftyp') {
    const brand = ascii(bytes, 8, 12)
    if (MOV_BRAND_PATTERN.test(brand)) {
      return { mimeType: 'video/quicktime', mediaType: 'video', extension: 'mov' }
    }
    if (MP4_BRAND_PATTERN.test(brand)) {
      return { mimeType: 'video/mp4', mediaType: 'video', extension: 'mp4' }
    }
    return null
  }

  return null
}

/** Size + type validation against the phase limits. */
export function validateMediaFile(
  sizeBytes: number,
  detected: DetectedMedia | null
): { ok: true } | { ok: false; error: string } {
  if (sizeBytes <= 0) return { ok: false, error: MEDIA_ERRORS.empty }
  if (!detected) return { ok: false, error: MEDIA_ERRORS.unsupported }

  const limit = MEDIA_LIMITS[detected.mediaType].maxBytes
  if (sizeBytes > limit) {
    return {
      ok: false,
      error: detected.mediaType === 'image' ? MEDIA_ERRORS.imageTooLarge : MEDIA_ERRORS.videoTooLarge,
    }
  }
  return { ok: true }
}

/**
 * Normalizes a user-supplied filename for safe display and storage metadata:
 * strips path components, control characters and dangerous sequences, and
 * enforces a sane length. Never trust the extension from it.
 */
export function sanitizeFilename(name: string): string {
  const base = (name ?? '').split(/[/\\]/).pop() ?? ''
  const cleaned = base
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/[<>:"|?*]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\.+/, '')
    .trim()

  if (!cleaned) return 'dosya'
  return cleaned.length > 120 ? cleaned.slice(-120) : cleaned
}

/**
 * Builds the storage object path:
 *   <user_id>/<workspace_id>/<uuid>.<extension>
 * The first folder is the ownership boundary used by the storage RLS policies.
 */
export function buildStoragePath(
  userId: string,
  workspaceId: string,
  extension: DetectedMedia['extension'],
  objectId: string
): string {
  return `${userId}/${workspaceId}/${objectId}.${extension}`
}

/**
 * Validates a client-supplied storage path on the server before touching it:
 * exactly three safe segments, owned by the requesting user, allowed extension.
 */
export function isValidStoragePath(path: string, userId: string): boolean {
  if (typeof path !== 'string' || path.length === 0 || path.length > 512) return false
  if (path.includes('..') || path.includes('\\')) return false
  const segments = path.split('/')
  if (segments.length !== 3) return false
  if (segments[0] !== userId) return false
  if (!segments[1] || !segments[2]) return false
  const extension = segments[2].split('.').pop() ?? ''
  return extension in MEDIA_EXTENSION_TO_MIME
}

export interface MediaRecord {
  id: string
  user_id: string
  workspace_id: string
  storage_path: string
  original_filename: string
  mime_type: string
  file_size: number
  media_type: MediaType
  upload_status: string
  created_at: string
}
