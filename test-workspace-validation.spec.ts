// Unit tests for the pure Workspace API helpers — runs fully locally,
// no dev server, no Supabase connection required.
// Run: npx playwright test test-workspace-validation.spec.ts

import { test, expect } from '@playwright/test'

import {
  ALLOWED_LOGO_MIME_TYPES,
  extractLogoStoragePath,
  mapWorkspaceDbError,
  safeParseJson,
  validateWorkspacePayload,
} from './src/lib/workspace-validation'

const SUPABASE_URL = 'https://fmrufmpikrvenolgbhqd.supabase.co'
const USER_ID = '11111111-1111-1111-1111-111111111111'

test.describe('validateWorkspacePayload — create', () => {
  test('geçerli girdi kırpılır (trim)', () => {
    const result = validateWorkspacePayload(
      { name: '  Kahve Dükkanım  ', sector: ' cafe ', brand_color: ' #123ABC ' },
      'create'
    )
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.data.name).toBe('Kahve Dükkanım')
      expect(result.data.sector).toBe('cafe')
      expect(result.data.brand_color).toBe('#123ABC')
    }
  })

  test('eksik zorunlu alan → 400', () => {
    const result = validateWorkspacePayload({ name: 'X' }, 'create')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.status).toBe(400)
  })

  test('null zorunlu alan → 400 (NOT NULL koruması)', () => {
    const result = validateWorkspacePayload({ name: null, sector: 'cafe' }, 'create')
    expect(result.ok).toBe(false)
  })

  test('sayısal name → 400 (tip kontrolü)', () => {
    const result = validateWorkspacePayload({ name: 42, sector: 'cafe' }, 'create')
    expect(result.ok).toBe(false)
  })

  test('trim sonrası boş sector → 400', () => {
    const result = validateWorkspacePayload({ name: 'X', sector: '   ' }, 'create')
    expect(result.ok).toBe(false)
  })

  test('limit aşan name → 400 ve mesaj limiti içerir', () => {
    const result = validateWorkspacePayload({ name: 'a'.repeat(121), sector: 'cafe' }, 'create')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toContain('120')
  })

  test('bilinmeyen alan reddedilir', () => {
    const result = validateWorkspacePayload(
      { name: 'X', sector: 'cafe', instagram_password: 'hax' },
      'create'
    )
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toContain('Geçersiz alan')
  })

  test('nesne olmayan gövde → 400', () => {
    expect(validateWorkspacePayload('hello', 'create').ok).toBe(false)
    expect(validateWorkspacePayload([1, 2], 'create').ok).toBe(false)
    expect(validateWorkspacePayload(null, 'create').ok).toBe(false)
  })
})

test.describe('validateWorkspacePayload — update', () => {
  test('boş body → 400', () => {
    const result = validateWorkspacePayload({}, 'update')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toContain('en az bir alan')
  })

  test('kısmi güncelleme yalnızca verilen alanları içerir', () => {
    const result = validateWorkspacePayload({ name: ' Yeni İsim ' }, 'update')
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.data).toEqual({ name: 'Yeni İsim' })
  })

  test('null name → 400; null description → izinli (nullable kolon)', () => {
    expect(validateWorkspacePayload({ name: null }, 'update').ok).toBe(false)
    const result = validateWorkspacePayload({ description: null }, 'update')
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.data.description).toBeNull()
  })

  test('geçersiz tip brand_color → 400', () => {
    const result = validateWorkspacePayload({ brand_color: 5 }, 'update')
    expect(result.ok).toBe(false)
  })
})

test.describe('mapWorkspaceDbError — hata sızıntısı koruması', () => {
  test('unique ihlali (23505) → 409 + Türkçe mesaj, DB detayı sızmadan', () => {
    const result = mapWorkspaceDbError({
      code: '23505',
      message:
        'duplicate key value violates unique constraint "business_workspaces_user_id_key"',
    })
    expect(result.status).toBe(409)
    expect(result.error).toContain('zaten')
    expect(result.error).not.toContain('constraint')
    expect(result.error).not.toContain('business_workspaces')
    expect(result.error).not.toContain('duplicate')
  })

  test('RLS ihlali (42501) → 403', () => {
    const result = mapWorkspaceDbError({ code: '42501', message: 'new row violates row-level security policy' })
    expect(result.status).toBe(403)
    expect(result.error).not.toContain('row-level')
  })

  test('PGRST116 → 404 İşletme bulunamadı', () => {
    const result = mapWorkspaceDbError({ code: 'PGRST116', message: 'JSON object requested, multiple (or no) rows returned' })
    expect(result.status).toBe(404)
    expect(result.error).toContain('bulunamadı')
  })

  test('bilinmeyen hata → 500 + genel mesaj (tablo/hata adı sızmadan)', () => {
    const result = mapWorkspaceDbError({
      message: 'relation "business_workspaces" does not exist',
      details: 'internal schema details',
    })
    expect(result.status).toBe(500)
    expect(result.error).not.toContain('business_workspaces')
    expect(result.error).not.toContain('relation')
  })
})

test.describe('extractLogoStoragePath — depolama yolu güvenliği', () => {
  test('geçerli logo URL → depolama yolu', () => {
    const url = `${SUPABASE_URL}/storage/v1/object/public/business-logos/${USER_ID}/123.png`
    expect(extractLogoStoragePath(url, SUPABASE_URL, USER_ID)).toBe(`${USER_ID}/123.png`)
  })

  test('başka origin → null', () => {
    const url = `https://evil.example.com/storage/v1/object/public/business-logos/${USER_ID}/123.png`
    expect(extractLogoStoragePath(url, SUPABASE_URL, USER_ID)).toBeNull()
  })

  test('farklı bucket → null', () => {
    const url = `${SUPABASE_URL}/storage/v1/object/public/other-bucket/${USER_ID}/123.png`
    expect(extractLogoStoragePath(url, SUPABASE_URL, USER_ID)).toBeNull()
  })

  test('başka kullanıcının klasörü → null (sahiplik)', () => {
    const url = `${SUPABASE_URL}/storage/v1/object/public/business-logos/99999999-2222-3333-4444-555555555555/123.png`
    expect(extractLogoStoragePath(url, SUPABASE_URL, USER_ID)).toBeNull()
  })

  test('path traversal → null', () => {
    const url = `${SUPABASE_URL}/storage/v1/object/public/business-logos/${USER_ID}/../secret.png`
    expect(extractLogoStoragePath(url, SUPABASE_URL, USER_ID)).toBeNull()
  })

  test('boş veya geçersiz değerler → null', () => {
    expect(extractLogoStoragePath(null, SUPABASE_URL, USER_ID)).toBeNull()
    expect(extractLogoStoragePath('', SUPABASE_URL, USER_ID)).toBeNull()
    expect(extractLogoStoragePath('not-a-url', SUPABASE_URL, USER_ID)).toBeNull()
    expect(extractLogoStoragePath(`${SUPABASE_URL}/storage/v1/object/public/business-logos/`, SUPABASE_URL, USER_ID)).toBeNull()
  })
})

test.describe('safeParseJson', () => {
  test('geçerli JSON → ok', async () => {
    const request = new Request('http://localhost/api', {
      method: 'POST',
      body: JSON.stringify({ name: 'X' }),
    })
    const result = await safeParseJson(request)
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.data).toEqual({ name: 'X' })
  })

  test('bozuk JSON → 400 sınıfı hata', async () => {
    const request = new Request('http://localhost/api', {
      method: 'POST',
      body: '{broken',
      headers: { 'content-type': 'application/json' },
    })
    const result = await safeParseJson(request)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toContain('JSON')
  })
})

test.describe('ALLOWED_LOGO_MIME_TYPES — Storage bucket ile eşleşme', () => {
  test('tam olarak dört tür; SVG/HEIC/AVIF yok', () => {
    expect([...ALLOWED_LOGO_MIME_TYPES]).toEqual([
      'image/png',
      'image/jpeg',
      'image/webp',
      'image/gif',
    ])
    expect(ALLOWED_LOGO_MIME_TYPES).not.toContain('image/svg+xml')
    expect(ALLOWED_LOGO_MIME_TYPES).not.toContain('image/heic')
    expect(ALLOWED_LOGO_MIME_TYPES).not.toContain('image/avif')
  })
})
