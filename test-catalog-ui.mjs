// Catalog UI smoke tests — lightweight, no screenshots, no local build.
//
// Requires a running dev server (BASE_URL, default http://localhost:3000).
// Authenticated checks additionally require PILUS_TEST_STORAGE_STATE
// (Playwright storageState JSON of an authenticated session).
//
// Run: node test-catalog-ui.mjs
import { chromium } from '@playwright/test'

const BASE = process.env.BASE_URL || 'http://localhost:3000'
const STORAGE_STATE = process.env.PILUS_TEST_STORAGE_STATE
const failures = []

async function main() {
  const browser = await chromium.launch()

  // 1) Anonim erişim: /dashboard/catalog → /login yönlendirmesi
  {
    const context = await browser.newContext()
    const page = await context.newPage()
    await page.goto(`${BASE}/dashboard/catalog`, { waitUntil: 'networkidle' })
    const path = new URL(page.url()).pathname
    if (path !== '/login') {
      failures.push(`anonim /dashboard/catalog → ${path} (beklenen: /login)`)
    } else {
      console.log('✓ anonim /dashboard/catalog /login adresine yönlendiriliyor')
    }
    await context.close()
  }

  // 2) Kimlik doğrulamalı: sayfa başlığı ve "Yeni Ekle" butonu
  if (STORAGE_STATE) {
    const context = await browser.newContext({ storageState: STORAGE_STATE })
    const page = await context.newPage()
    await page.goto(`${BASE}/dashboard/catalog`, { waitUntil: 'networkidle' })
    await page.waitForTimeout(300)

    const titleVisible = await page
      .getByText('Ürünler ve Hizmetler')
      .first()
      .isVisible()
      .catch(() => false)
    if (!titleVisible) {
      failures.push('auth: "Ürünler ve Hizmetler" başlığı görünür değil')
    } else {
      console.log('✓ katalog sayfası başlığı görünüyor')
    }

    const noWorkspace = await page
      .getByText('Önce işletmenizi oluşturun')
      .first()
      .isVisible()
      .catch(() => false)

    if (noWorkspace) {
      console.log('• kullanıcının işletmesi yok — "Yeni Ekle" kontrolü atlandı')
    } else {
      const addVisible = await page
        .getByRole('button', { name: 'Yeni Ekle' })
        .first()
        .isVisible()
        .catch(() => false)
      if (!addVisible) {
        failures.push('auth: "Yeni Ekle" butonu görünür değil')
      } else {
        console.log('✓ "Yeni Ekle" butonu görünüyor')
      }
    }

    await context.close()
  } else {
    console.log('• PILUS_TEST_STORAGE_STATE yok — kimlik doğrulamalı UI kontrolleri atlandı')
  }

  await browser.close()

  if (failures.length > 0) {
    console.error('✗ Catalog UI smoke başarısız:')
    for (const f of failures) console.error('  -', f)
    process.exit(1)
  }
  console.log('✓ Catalog UI smoke tamam')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
