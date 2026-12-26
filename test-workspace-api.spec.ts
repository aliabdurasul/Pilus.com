// HTTP-level Workspace API tests.
//
// NOT RUN locally: requires a running dev server (PILUS_TEST_BASE_URL, default
// http://127.0.0.1:3000) and a remote Supabase project. Authentication-dependent
// cases additionally require PILUS_TEST_STORAGE_STATE (Playwright storageState JSON
// of an authenticated session) and PILUS_TEST_WORKSPACE_ID (a workspace owned by
// that session's user). When prerequisites are missing the tests SKIP — they never
// report a fake pass.
//
// Run (when prerequisites exist): npx playwright test test-workspace-api.spec.ts

import { test, expect } from '@playwright/test'

const BASE_URL = process.env.PILUS_TEST_BASE_URL ?? 'http://127.0.0.1:3000'
const STORAGE_STATE = process.env.PILUS_TEST_STORAGE_STATE
const WORKSPACE_ID = process.env.PILUS_TEST_WORKSPACE_ID

// Unknown/random workspace ids — guaranteed not to exist or not to be owned
const NONEXISTENT_ID = '00000000-0000-0000-0000-000000000002'

test.beforeAll(async ({ request }) => {
  const res = await request.get(`${BASE_URL}/api/hello`).catch(() => null)
  test.skip(
    !res || !res.ok(),
    `Dev server erişilemiyor (${BASE_URL}) — Workspace API HTTP testleri NOT RUN`
  )
})

test.describe('Anonim istekler → 401', () => {
  test('GET /api/workspaces → 401', async ({ request }) => {
    const res = await request.get(`${BASE_URL}/api/workspaces`)
    expect(res.status()).toBe(401)
  })

  test('POST /api/workspaces → 401', async ({ request }) => {
    const res = await request.post(`${BASE_URL}/api/workspaces`, {
      data: { name: 'X', sector: 'cafe' },
    })
    expect(res.status()).toBe(401)
  })

  test('DELETE /api/workspaces/[id]/logo → 401', async ({ request }) => {
    const res = await request.delete(`${BASE_URL}/api/workspaces/${NONEXISTENT_ID}/logo`)
    expect(res.status()).toBe(401)
  })
})

test.describe('Kimlik doğrulamalı akışlar', () => {
  test.skip(
    !STORAGE_STATE,
    'PILUS_TEST_STORAGE_STATE gerekli (auth session) — NOT RUN'
  )

  test('bozuk JSON → 400', async ({ request }) => {
    const res = await request.post(`${BASE_URL}/api/workspaces`, {
      headers: { 'content-type': 'application/json' },
      data: '{broken',
    })
    expect(res.status()).toBe(400)
  })

  test('geçersiz PATCH (bilinmeyen alan) → 400', async ({ request }) => {
    test.skip(!WORKSPACE_ID, 'PILUS_TEST_WORKSPACE_ID gerekli — NOT RUN')
    const res = await request.patch(`${BASE_URL}/api/workspaces/${WORKSPACE_ID}`, {
      data: { instagram_password: 'x' },
    })
    expect(res.status()).toBe(400)
  })

  test('null zorunlu alan PATCH → 400', async ({ request }) => {
    test.skip(!WORKSPACE_ID, 'PILUS_TEST_WORKSPACE_ID gerekli — NOT RUN')
    const res = await request.patch(`${BASE_URL}/api/workspaces/${WORKSPACE_ID}`, {
      data: { name: null },
    })
    expect(res.status()).toBe(400)
  })

  test('geçerli PATCH → 200 ve alan güncellenir', async ({ request }) => {
    test.skip(!WORKSPACE_ID, 'PILUS_TEST_WORKSPACE_ID gerekli — NOT RUN')
    const res = await request.patch(`${BASE_URL}/api/workspaces/${WORKSPACE_ID}`, {
      data: { description: 'Test açıklama' },
    })
    expect(res.status()).toBe(200)
    const body = await res.json()
    expect(body.workspace?.description).toBe('Test açıklama')
  })

  test('ikinci workspace oluşturma → 409', async ({ request }) => {
    test.skip(
      !WORKSPACE_ID,
      'PILUS_TEST_WORKSPACE_ID gerekli (kullanıcının mevcut işletmesi olmalı) — NOT RUN'
    )
    const res = await request.post(`${BASE_URL}/api/workspaces`, {
      data: { name: `Test ${Date.now()}`, sector: 'cafe' },
    })
    expect(res.status()).toBe(409)
    const body = await res.json()
    expect(body.error).toContain('zaten')
  })

  test("başka kullanıcının workspace'ine erişim → 404 (erişim reddi)", async ({ request }) => {
    test.skip(!WORKSPACE_ID, 'PILUS_TEST_WORKSPACE_ID gerekli — NOT RUN')
    // Kendi workspace'imiz dışında rastgele id: sahiplik filtresi 404 döndürmeli
    const res = await request.get(`${BASE_URL}/api/workspaces/00000000-0000-0000-0000-000000000001`)
    expect(res.status()).toBe(404)
  })

  test('var olmayan workspace DELETE → 404', async ({ request }) => {
    const res = await request.delete(`${BASE_URL}/api/workspaces/${NONEXISTENT_ID}`)
    expect(res.status()).toBe(404)
  })

  test('logo DELETE sahiplik kontrolü → başkasının workspace id ile 404', async ({ request }) => {
    const res = await request.delete(`${BASE_URL}/api/workspaces/00000000-0000-0000-0000-000000000003/logo`)
    expect(res.status()).toBe(404)
  })
})
