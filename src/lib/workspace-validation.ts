// Pure validation, error-mapping, and storage-path helpers for the Workspace API.
// Deliberately dependency-free (no Supabase / Next imports) so it stays unit-testable
// without a database or server runtime.

export const WORKSPACE_LIMITS = {
  name: 120,
  sector: 60,
  description: 1000,
  brand_name: 120,
  brand_color: 20,
  brand_voice: 60,
} as const

// Must match the business-logos Storage bucket allowlist exactly.
export const ALLOWED_LOGO_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'] as const
export const MAX_LOGO_SIZE_BYTES = 5 * 1024 * 1024 // 5 MB

const KNOWN_FIELDS = ['name', 'sector', 'description', 'brand_name', 'brand_color', 'brand_voice'] as const
const REQUIRED_FIELDS: ReadonlySet<string> = new Set(['name', 'sector'])

const FIELD_LABELS_TR: Record<string, string> = {
  name: 'İşletme adı',
  sector: 'Sektör',
  description: 'Açıklama',
  brand_name: 'Marka adı',
  brand_color: 'Ana renk',
  brand_voice: 'Marka tonu',
}

export type WorkspaceFieldValues = Partial<
  Record<(typeof KNOWN_FIELDS)[number], string | null>
>

export type WorkspacePayloadResult =
  | { ok: true; data: WorkspaceFieldValues }
  | { ok: false; status: number; error: string }

export type JsonBodyResult =
  | { ok: true; data: unknown }
  | { ok: false; error: string }

export type DbErrorResult = { status: number; error: string }

export async function safeParseJson(request: Request): Promise<JsonBodyResult> {
  try {
    const data = await request.json()
    return { ok: true, data }
  } catch {
    return { ok: false, error: 'Geçersiz istek gövdesi: JSON okunamadı.' }
  }
}

type FieldOutcome = { value: string | null | undefined } | { error: string }

function validateField(field: string, value: unknown, mode: 'create' | 'update'): FieldOutcome {
  const label = FIELD_LABELS_TR[field] ?? field
  const max = WORKSPACE_LIMITS[field as keyof typeof WORKSPACE_LIMITS]
  // name & sector map to NOT NULL columns: null must be rejected in every mode
  const notNull = REQUIRED_FIELDS.has(field)
  const required = mode === 'create' && notNull

  if (value === undefined) {
    return required ? { error: `${label} zorunludur.` } : { value: undefined }
  }
  if (value === null) {
    // null only acceptable for schema-nullable optional fields
    return notNull ? { error: `${label} boş bırakılamaz.` } : { value: null }
  }
  if (typeof value !== 'string') {
    return { error: `${label} metin olmalıdır.` }
  }
  const trimmed = value.trim()
  if (required && trimmed.length === 0) {
    return { error: `${label} boş bırakılamaz.` }
  }
  if (trimmed.length > max) {
    return { error: `${label} en fazla ${max} karakter olabilir.` }
  }
  return { value: trimmed }
}

export function validateWorkspacePayload(
  body: unknown,
  mode: 'create' | 'update'
): WorkspacePayloadResult {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, status: 400, error: 'Geçersiz istek gövdesi: JSON nesnesi bekleniyor.' }
  }
  const record = body as Record<string, unknown>

  for (const key of Object.keys(record)) {
    if (!KNOWN_FIELDS.includes(key as (typeof KNOWN_FIELDS)[number])) {
      return { ok: false, status: 400, error: `Geçersiz alan: "${key.slice(0, 40)}"` }
    }
  }

  const data: WorkspaceFieldValues = {}
  let provided = 0

  for (const field of KNOWN_FIELDS) {
    const outcome = validateField(field, record[field], mode)
    if ('error' in outcome) {
      return { ok: false, status: 400, error: outcome.error }
    }
    if (outcome.value !== undefined) {
      data[field] = outcome.value
      provided += 1
    }
  }

  if (mode === 'update' && provided === 0) {
    return { ok: false, status: 400, error: 'Güncellenecek en az bir alan gönderilmelidir.' }
  }

  return { ok: true, data }
}

// Maps Supabase/Postgres errors to safe HTTP responses.
// Never returns raw database messages: constraint/table names must not leak to clients.
export function mapWorkspaceDbError(error: unknown): DbErrorResult {
  const code = (error as { code?: string } | null | undefined)?.code

  if (code === '23505') {
    // unique_violation → business_workspaces_user_id_key (one user = one workspace)
    return {
      status: 409,
      error:
        'Bu hesap için zaten bir işletme oluşturulmuş. Her kullanıcı yalnızca bir işletmeye sahip olabilir.',
    }
  }
  if (code === '42501') {
    // insufficient_privilege (RLS) → ownership violated
    return { status: 403, error: 'Bu işlem için yetkiniz yok.' }
  }
  if (code === 'PGRST116') {
    // .single() matched no rows → not found or not owned
    return { status: 404, error: 'İşletme bulunamadı.' }
  }

  console.error('[workspace-api] unexpected database error:', error)
  return { status: 500, error: 'Beklenmeyen bir sunucu hatası oluştu. Lütfen tekrar deneyin.' }
}

// Derives the Storage object path from a public logo URL.
// Returns null for anything that is not a logo of this user in the business-logos bucket,
// so cleanup code can never delete another user's file or an unrelated object.
export function extractLogoStoragePath(
  logoUrl: unknown,
  supabaseUrl: string,
  userId: string
): string | null {
  if (typeof logoUrl !== 'string' || logoUrl.length === 0) return null
  if (typeof supabaseUrl !== 'string' || supabaseUrl.length === 0) return null
  if (typeof userId !== 'string' || userId.length === 0) return null

  let origin: string
  try {
    origin = new URL(supabaseUrl).origin
  } catch {
    return null
  }

  const marker = '/storage/v1/object/public/business-logos/'
  const prefix = `${origin}${marker}`
  if (!logoUrl.startsWith(prefix)) return null

  const objectPath = logoUrl.slice(prefix.length)
  if (objectPath.length === 0) return null
  if (!objectPath.startsWith(`${userId}/`)) return null
  if (objectPath.includes('..')) return null

  return objectPath
}
