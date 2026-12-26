// Unit tests for the pure Catalog API helpers — runs fully locally,
// no dev server, no Supabase connection required.
// Run: npx playwright test test-catalog-validation.spec.ts

import { test, expect } from '@playwright/test'

import {
  MAX_CATALOG_PRICE,
  mapCatalogDbError,
  resolveWorkspaceId,
  validateCatalogPayload,
} from './src/lib/catalog-validation'

test.describe('validateCatalogPayload — create', () => {
  test('geçerli minimal girdi kırpılır ve yalnızca verilen alanları içerir', () => {
    const result = validateCatalogPayload(
      { type: 'product', name: '  Kahve  ' },
      'create'
    )
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.data.type).toBe('product')
      expect(result.data.name).toBe('Kahve')
      // Opsiyonel alanlar dokunulmaz; API varsayılanları uygular (price null, currency TRY…)
      expect(result.data.price).toBeUndefined()
      expect(result.data.currency).toBeUndefined()
    }
  })

  test('eksik type → 400', () => {
    const result = validateCatalogPayload({ name: 'X' }, 'create')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.status).toBe(400)
  })

  test('eksik ad → 400', () => {
    const result = validateCatalogPayload({ type: 'product' }, 'create')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.status).toBe(400)
  })

  test('null ad → 400 (NOT NULL koruması)', () => {
    const result = validateCatalogPayload({ type: 'product', name: null }, 'create')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.status).toBe(400)
  })

  test('geçersiz type → 400 ve anlaşılır mesaj', () => {
    const result = validateCatalogPayload({ type: 'food', name: 'X' }, 'create')
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.status).toBe(400)
      expect(result.error).toContain('product')
      expect(result.error).toContain('service')
    }
  })

  test('bilinmeyen alan reddedilir', () => {
    const result = validateCatalogPayload(
      { type: 'product', name: 'X', stock_count: 5 },
      'create'
    )
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.status).toBe(400)
      expect(result.error).toContain('stock_count')
    }
  })

  test('nesne olmayan gövde → 400', () => {
    expect(validateCatalogPayload('text', 'create').ok).toBe(false)
    expect(validateCatalogPayload([1, 2], 'create').ok).toBe(false)
    expect(validateCatalogPayload(null, 'create').ok).toBe(false)
  })
})

test.describe('validateCatalogPayload — fiyat', () => {
  test('negatif fiyat → 400', () => {
    const result = validateCatalogPayload(
      { type: 'product', name: 'X', price: -5 },
      'create'
    )
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toContain('negatif')
  })

  test('sayı olmayan fiyat → 400', () => {
    const result = validateCatalogPayload(
      { type: 'product', name: 'X', price: '149.90' },
      'create'
    )
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toContain('sayı')
  })

  test('null fiyat → izinli (fiyatsız kayıt)', () => {
    const result = validateCatalogPayload(
      { type: 'service', name: 'Danışmanlık', price: null },
      'create'
    )
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.data.price).toBeNull()
  })

  test('sıfır fiyat → izinli', () => {
    const result = validateCatalogPayload(
      { type: 'product', name: 'X', price: 0 },
      'create'
    )
    expect(result.ok).toBe(true)
  })

  test(`MAX_CATALOG_PRICE üstü → 400 (kolon sınırı ${MAX_CATALOG_PRICE})`, () => {
    const result = validateCatalogPayload(
      { type: 'product', name: 'X', price: MAX_CATALOG_PRICE + 1 },
      'create'
    )
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toContain('büyük')
  })
})

test.describe('validateCatalogPayload — diğer alanlar', () => {
  test('currency küçük harf → büyük harfe normalize edilir', () => {
    const result = validateCatalogPayload(
      { type: 'product', name: 'X', currency: ' try ' },
      'create'
    )
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.data.currency).toBe('TRY')
  })

  test('currency 2 harf → 400', () => {
    const result = validateCatalogPayload(
      { type: 'product', name: 'X', currency: 'US' },
      'create'
    )
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.status).toBe(400)
  })

  test('null currency → 400 (NOT NULL kolon)', () => {
    const result = validateCatalogPayload(
      { type: 'product', name: 'X', currency: null },
      'create'
    )
    expect(result.ok).toBe(false)
  })

  test('boş açıklama → null olarak saklanır', () => {
    const result = validateCatalogPayload(
      { type: 'product', name: 'X', description: '   ' },
      'create'
    )
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.data.description).toBeNull()
  })

  test('is_active metin → 400; boolean → izinli', () => {
    const bad = validateCatalogPayload(
      { type: 'product', name: 'X', is_active: 'true' },
      'create'
    )
    expect(bad.ok).toBe(false)

    const good = validateCatalogPayload(
      { type: 'product', name: 'X', is_active: false },
      'create'
    )
    expect(good.ok).toBe(true)
    if (good.ok) expect(good.data.is_active).toBe(false)
  })

  test('sort_order tam sayı değil → 400; negatif → 400', () => {
    const fractional = validateCatalogPayload(
      { type: 'product', name: 'X', sort_order: 1.5 },
      'create'
    )
    expect(fractional.ok).toBe(false)

    const negative = validateCatalogPayload(
      { type: 'product', name: 'X', sort_order: -1 },
      'create'
    )
    expect(negative.ok).toBe(false)
  })
})

test.describe('validateCatalogPayload — update', () => {
  test('boş body → 400', () => {
    const result = validateCatalogPayload({}, 'update')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.status).toBe(400)
  })

  test('kısmi güncelleme yalnızca verilen alanları içerir', () => {
    const result = validateCatalogPayload({ is_active: false }, 'update')
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.data.is_active).toBe(false)
      expect(result.data.name).toBeUndefined()
      expect(result.data.type).toBeUndefined()
    }
  })

  test('null name PATCH → 400 (NOT NULL koruması)', () => {
    const result = validateCatalogPayload({ name: null }, 'update')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.status).toBe(400)
  })

  test('null description PATCH → izinli (nullable kolon)', () => {
    const result = validateCatalogPayload({ description: null }, 'update')
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.data.description).toBeNull()
  })
})

test.describe('mapCatalogDbError — hata sızıntısı koruması', () => {
  test('FK ihlali (23503) → 404 + işletme bulunamadı', () => {
    const mapped = mapCatalogDbError({ code: '23503' })
    expect(mapped.status).toBe(404)
    expect(mapped.error).toContain('İşletme')
  })

  test('check ihlali (23514) → 400', () => {
    const mapped = mapCatalogDbError({ code: '23514' })
    expect(mapped.status).toBe(400)
  })

  test('sayı taşması (22003) → 400 + fiyat mesajı', () => {
    const mapped = mapCatalogDbError({ code: '22003' })
    expect(mapped.status).toBe(400)
    expect(mapped.error).toContain('Fiyat')
  })

  test('RLS ihlali (42501) → 403', () => {
    const mapped = mapCatalogDbError({ code: '42501' })
    expect(mapped.status).toBe(403)
  })

  test('PGRST116 → 404 Kayıt bulunamadı', () => {
    const mapped = mapCatalogDbError({ code: 'PGRST116' })
    expect(mapped.status).toBe(404)
    expect(mapped.error).toContain('Kayıt')
  })

  test('bilinmeyen hata → 500 + genel mesaj (tablo/hata adı sızmadan)', () => {
    const mapped = mapCatalogDbError({
      message: 'relation "catalog_items" does not exist',
      code: '42P01',
    })
    expect(mapped.status).toBe(500)
    expect(mapped.error).not.toContain('catalog_items')
    expect(mapped.error).not.toContain('relation')
  })
})

test.describe('resolveWorkspaceId', () => {
  test('dolu satır → ilk workspace id', () => {
    expect(resolveWorkspaceId([{ id: 'a' }, { id: 'b' }])).toBe('a')
  })

  test('boş / null / undefined → null', () => {
    expect(resolveWorkspaceId([])).toBeNull()
    expect(resolveWorkspaceId(null)).toBeNull()
    expect(resolveWorkspaceId(undefined)).toBeNull()
  })
})
