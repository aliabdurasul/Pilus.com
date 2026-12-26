// HTTP-level Catalog API tests.
//
// NOT RUN locally: requires a running dev server (PILUS_TEST_BASE_URL, default
// http://127.0.0.1:3000) and a remote Supabase project. Authentication-dependent
// cases additionally require PILUS_TEST_STORAGE_STATE (Playwright storageState JSON
// of an authenticated session). That user must already own a workspace, because
// catalog items always belong to the user's single workspace. When prerequisites
// are missing the tests SKIP — they never report a fake pass.
//
// Run (when prerequisites exist): npx playwright test test-catalog-api.spec.ts

import { test, expect } from '@playwright/test'

const BASE_URL = process.env.PILUS_TEST_BASE_URL ?? 'http://127.0.0.1:3000'
const STORAGE_STATE = process.env.PILUS_TEST_STORAGE_STATE

// Unknown/random catalog item ids — guaranteed not to exist or not to be owned
const NONEXISTENT_ID = '00000000-0000-0000-0000-000000000002'

test.beforeAll(async ({ request }) => {
  const res = await request.get(`${BASE_URL}/api/hello`).catch(() => null)
  test.skip(
    !res || !res.ok(),
    `Dev server erişilemiyor (${BASE_URL}) — Catalog API HTTP testleri NOT RUN`
  )
})

test.describe('Anonim istekler → 401', () => {
  test('GET /api/catalog → 401', async ({ request }) => {
    const res = await request.get(`${BASE_URL}/api/catalog`)
    expect(res.status()).toBe(401)
  })

  test('POST /api/catalog → 401', async ({ request }) => {
    const res = await request.post(`${BASE_URL}/api/catalog`, {
      data: { type: 'product', name: 'X' },
    })
    expect(res.status()).toBe(401)
  })

  test('PATCH /api/catalog/[id] → 401', async ({ request }) => {
    const res = await request.patch(`${BASE_URL}/api/catalog/${NONEXISTENT_ID}`, {
      data: { name: 'X' },
    })
    expect(res.status()).toBe(401)
  })

  test('DELETE /api/catalog/[id] → 401', async ({ request }) => {
    const res = await request.delete(`${BASE_URL}/api/catalog/${NONEXISTENT_ID}`)
    expect(res.status()).toBe(401)
  })
})

test.describe('Kimlik doğrulamalı akışlar', () => {
  test.skip(
    !STORAGE_STATE,
    'PILUS_TEST_STORAGE_STATE gerekli (auth session) — NOT RUN'
  )
  test.use({ storageState: STORAGE_STATE })

  test('bozuk JSON → 400', async ({ request }) => {
    const res = await request.post(`${BASE_URL}/api/catalog`, {
      headers: { 'content-type': 'application/json' },
      data: '{broken',
    })
    expect(res.status()).toBe(400)
  })

  test('bilinmeyen alan → 400', async ({ request }) => {
    const res = await request.post(`${BASE_URL}/api/catalog`, {
      data: { type: 'product', name: 'X', stock: 3 },
    })
    expect(res.status()).toBe(400)
  })

  test('geçersiz type → 400', async ({ request }) => {
    const res = await request.post(`${BASE_URL}/api/catalog`, {
      data: { type: 'food', name: 'X' },
    })
    expect(res.status()).toBe(400)
  })

  test('negatif fiyat → 400', async ({ request }) => {
    const res = await request.post(`${BASE_URL}/api/catalog`, {
      data: { type: 'product', name: 'X', price: -5 },
    })
    expect(res.status()).toBe(400)
  })

  test('eksik ad → 400', async ({ request }) => {
    const res = await request.post(`${BASE_URL}/api/catalog`, {
      data: { type: 'service' },
    })
    expect(res.status()).toBe(400)
  })

  test('yaşam döngüsü: oluştur → listele → güncelle → sil', async ({ request }) => {
    // Oluşturma
    const createRes = await request.post(`${BASE_URL}/api/catalog`, {
      data: {
        type: 'product',
        name: `Test Ürün ${Date.now()}`,
        description: 'Test açıklama',
        price: 149.9,
      },
    })
    expect(createRes.status()).toBe(200)
    const created = await createRes.json()
    expect(created.item?.id).toBeTruthy()
    expect(created.item?.currency).toBe('TRY') // varsayılan para birimi
    expect(created.item?.is_active).toBe(true) // varsayılan durum
    const itemId = created.item.id as string

    // Listeleme: kayıt listede
    const listRes = await request.get(`${BASE_URL}/api/catalog`)
    expect(listRes.status()).toBe(200)
    const list = await listRes.json()
    expect(Array.isArray(list.items)).toBe(true)
    expect(list.items.some((i: { id: string }) => i.id === itemId)).toBe(true)

    // Güncelleme: is_active toggle
    const patchRes = await request.patch(`${BASE_URL}/api/catalog/${itemId}`, {
      data: { is_active: false },
    })
    expect(patchRes.status()).toBe(200)
    const patched = await patchRes.json()
    expect(patched.item?.is_active).toBe(false)

    // Silme
    const deleteRes = await request.delete(`${BASE_URL}/api/catalog/${itemId}`)
    expect(deleteRes.status()).toBe(200)

    // Silme sonrası listede yok
    const listRes2 = await request.get(`${BASE_URL}/api/catalog`)
    const list2 = await listRes2.json()
    expect(list2.items.some((i: { id: string }) => i.id === itemId)).toBe(false)
  })

  test('null name PATCH → 400 (validasyon sahiplikten önce)', async ({ request }) => {
    const res = await request.patch(`${BASE_URL}/api/catalog/${NONEXISTENT_ID}`, {
      data: { name: null },
    })
    expect(res.status()).toBe(400)
  })

  test('boş PATCH body → 400', async ({ request }) => {
    const res = await request.patch(`${BASE_URL}/api/catalog/${NONEXISTENT_ID}`, {
      data: {},
    })
    expect(res.status()).toBe(400)
  })

  test("başka kullanıcının / var olmayan kaydına erişim → 404", async ({ request }) => {
    const patchRes = await request.patch(`${BASE_URL}/api/catalog/${NONEXISTENT_ID}`, {
      data: { description: 'Test' },
    })
    expect(patchRes.status()).toBe(404)

    const deleteRes = await request.delete(`${BASE_URL}/api/catalog/${NONEXISTENT_ID}`)
    expect(deleteRes.status()).toBe(404)
  })
})
