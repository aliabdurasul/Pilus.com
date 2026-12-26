// Pure validation and error-mapping helpers for the Catalog API.
// Deliberately dependency-free (no Supabase / Next imports) so it stays unit-testable
// without a database or server runtime — same approach as workspace-validation.ts.

export const CATALOG_ITEM_TYPES = ['product', 'service'] as const
export type CatalogItemType = (typeof CATALOG_ITEM_TYPES)[number]

export const CATALOG_LIMITS = {
  name: 120,
  description: 1000,
  currency: 3,
} as const

// numeric(12, 2) column ceiling: 9,999,999,999.99
export const MAX_CATALOG_PRICE = 9_999_999_999.99

export const DEFAULT_CURRENCY = 'TRY'

const KNOWN_FIELDS = [
  'type',
  'name',
  'description',
  'price',
  'currency',
  'is_active',
  'sort_order',
] as const

const FIELD_LABELS_TR: Record<string, string> = {
  type: 'Tür',
  name: 'Ad',
  description: 'Açıklama',
  price: 'Fiyat',
  currency: 'Para birimi',
  is_active: 'Aktif durumu',
  sort_order: 'Sıra',
}

export type CatalogFieldValues = {
  type?: string
  name?: string
  description?: string | null
  price?: number | null
  currency?: string
  is_active?: boolean
  sort_order?: number
}

export type CatalogPayloadResult =
  | { ok: true; data: CatalogFieldValues }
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

type FieldOutcome = { value?: CatalogFieldValues[keyof CatalogFieldValues] } | { error: string }

function validateField(
  field: string,
  value: unknown,
  mode: 'create' | 'update'
): FieldOutcome {
  const label = FIELD_LABELS_TR[field] ?? field
  const required = mode === 'create' && (field === 'type' || field === 'name')

  if (value === undefined) {
    if (required) return { error: `${label} zorunludur.` }
    return {}
  }

  switch (field) {
    case 'type': {
      if (typeof value !== 'string' || !(CATALOG_ITEM_TYPES as readonly string[]).includes(value)) {
        return { error: "Tür yalnızca 'product' veya 'service' olabilir." }
      }
      return { value }
    }
    case 'name': {
      if (value === null) return { error: `${label} boş bırakılamaz.` }
      if (typeof value !== 'string') return { error: `${label} metin olmalıdır.` }
      const trimmed = value.trim()
      if (trimmed.length === 0) return { error: `${label} boş bırakılamaz.` }
      if (trimmed.length > CATALOG_LIMITS.name) {
        return { error: `${label} en fazla ${CATALOG_LIMITS.name} karakter olabilir.` }
      }
      return { value: trimmed }
    }
    case 'description': {
      if (value === null) return { value: null }
      if (typeof value !== 'string') return { error: `${label} metin olmalıdır.` }
      const trimmed = value.trim()
      if (trimmed.length > CATALOG_LIMITS.description) {
        return { error: `${label} en fazla ${CATALOG_LIMITS.description} karakter olabilir.` }
      }
      return { value: trimmed.length === 0 ? null : trimmed }
    }
    case 'price': {
      if (value === null) return { value: null }
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        return { error: `${label} sayı olmalıdır.` }
      }
      if (value < 0) return { error: `${label} negatif olamaz.` }
      if (value > MAX_CATALOG_PRICE) return { error: `${label} çok büyük.` }
      return { value: value }
    }
    case 'currency': {
      if (value === null) return { error: `${label} boş bırakılamaz.` }
      if (typeof value !== 'string') return { error: `${label} metin olmalıdır.` }
      const trimmed = value.trim().toUpperCase()
      if (!/^[A-Z]{3}$/.test(trimmed)) {
        return { error: `${label} 3 harfli bir kod olmalıdır (örn. TRY).` }
      }
      return { value: trimmed }
    }
    case 'is_active': {
      if (typeof value !== 'boolean') {
        return { error: `${label} yalnızca true veya false olabilir.` }
      }
      return { value }
    }
    case 'sort_order': {
      if (typeof value !== 'number' || !Number.isInteger(value)) {
        return { error: `${label} tam sayı olmalıdır.` }
      }
      if (value < 0) return { error: `${label} negatif olamaz.` }
      return { value }
    }
    default:
      return { error: `Geçersiz alan: "${field}"` }
  }
}

export function validateCatalogPayload(
  body: unknown,
  mode: 'create' | 'update'
): CatalogPayloadResult {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, status: 400, error: 'Geçersiz istek gövdesi: JSON nesnesi bekleniyor.' }
  }
  const record = body as Record<string, unknown>

  for (const key of Object.keys(record)) {
    if (!KNOWN_FIELDS.includes(key as (typeof KNOWN_FIELDS)[number])) {
      return { ok: false, status: 400, error: `Geçersiz alan: "${key.slice(0, 40)}"` }
    }
  }

  const data: CatalogFieldValues = {}
  let provided = 0

  for (const field of KNOWN_FIELDS) {
    const outcome = validateField(field, record[field], mode)
    if ('error' in outcome) {
      return { ok: false, status: 400, error: outcome.error }
    }
    if ('value' in outcome && outcome.value !== undefined) {
      data[field as keyof CatalogFieldValues] = outcome.value as never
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
export function mapCatalogDbError(error: unknown): DbErrorResult {
  const code = (error as { code?: string } | null | undefined)?.code

  if (code === '23503') {
    // foreign_key_violation → workspace_id does not exist (or is not visible)
    return { status: 404, error: 'İşletme bulunamadı. Önce bir işletme oluşturun.' }
  }
  if (code === '23514') {
    // check_violation → a column check (type / price / currency) failed
    return { status: 400, error: 'Gönderilen değerlerden biri geçersiz.' }
  }
  if (code === '22003') {
    // numeric_value_out_of_range
    return { status: 400, error: 'Fiyat çok büyük.' }
  }
  if (code === '42501') {
    // insufficient_privilege (RLS) → ownership violated
    return { status: 403, error: 'Bu işlem için yetkiniz yok.' }
  }
  if (code === 'PGRST116') {
    // .single() matched no rows → not found or not owned
    return { status: 404, error: 'Kayıt bulunamadı.' }
  }

  console.error('[catalog-api] unexpected database error:', error)
  return { status: 500, error: 'Beklenmeyen bir sunucu hatası oluştu. Lütfen tekrar deneyin.' }
}

// Resolves the calling user's single workspace id (one user = one workspace).
// Pure so it can be unit-tested without Supabase.
export function resolveWorkspaceId<T extends { id: string }>(
  rows: T[] | null | undefined
): string | null {
  const first = rows?.[0]
  return first ? first.id : null
}
