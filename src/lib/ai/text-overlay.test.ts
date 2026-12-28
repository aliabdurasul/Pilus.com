import { describe, expect, it } from 'vitest'
import sharp from 'sharp'
import { renderAdCreative, renderTextOverlayPng, AD_FORMAT_SIZES } from './text-overlay'

// Fixture: a deterministic 800x800 "product photo" (warm gradient + shapes).
async function fixtureImage(): Promise<Buffer> {
  const svg = `<svg width="800" height="800" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#B8A9D9"/><stop offset="1" stop-color="#7C6BAE"/>
    </linearGradient></defs>
    <rect width="800" height="800" fill="url(#g)"/>
    <ellipse cx="400" cy="470" rx="180" ry="120" fill="#C9B8E4"/>
    <rect x="360" y="300" width="80" height="140" rx="16" fill="#5E4B8A"/>
  </svg>`
  return sharp(Buffer.from(svg)).png().toBuffer()
}

describe('renderAdCreative — programmatic Turkish overlay', () => {
  it('renders a 1:1 PNG with the requested dimensions', async () => {
    const base = await fixtureImage()
    const out = await renderAdCreative(
      base,
      { title: 'Doğal Lavanta Sabunu', priceText: '79,90 TL', brandName: 'Sabun Atölyesi' },
      '1:1'
    )
    expect(out.width).toBe(1080)
    expect(out.height).toBe(1080)
    const meta = await sharp(out.data).metadata()
    expect(meta.width).toBe(1080)
    expect(meta.height).toBe(1080)
    expect(meta.format).toBe('png')
    // A real render with text has meaningful size (blank PNGs are tiny)
    expect(out.data.length).toBeGreaterThan(50_000)
  })

  it('renders a 4:5 PNG with the requested dimensions', async () => {
    const base = await fixtureImage()
    const out = await renderAdCreative(
      base,
      { title: 'İlk siparişe ücretsiz kargo', discountText: '%20 İndirim', priceText: '79,90 TL' },
      '4:5'
    )
    expect(out.width).toBe(1080)
    expect(out.height).toBe(1350)
    const meta = await sharp(out.data).metadata()
    expect(meta.height).toBe(1350)
  })

  it('draws the Turkish price text onto the image (pixel scan)', async () => {
    const base = await fixtureImage()
    // Scan the bottom-left region for the coral price pill.
    const out = await renderAdCreative(base, { title: 'Test', priceText: '79,90 TL' }, '1:1')
    const { data, info } = await sharp(out.data)
      .extract({ left: 0, top: 850, width: 540, height: 230 })
      .raw()
      .toBuffer({ resolveWithObject: true })
    let coralPixels = 0
    for (let i = 0; i < data.length; i += info.channels) {
      if (data[i] > 200 && data[i + 1] < 120 && data[i + 2] < 120) coralPixels += 1
    }
    expect(coralPixels).toBeGreaterThan(500)
  })

  it('does not render price pill when priceText is absent', async () => {
    const base = await fixtureImage()
    const out = await renderAdCreative(base, { title: 'Sade başlık' }, '1:1')
    // sample the same price area — should NOT be coral (no pill drawn)
    const { data } = await sharp(out.data)
      .extract({ left: 200, top: 920, width: 40, height: 40 })
      .raw()
      .toBuffer({ resolveWithObject: true })
    const coralish = data[0] > 200 && data[1] < 110
    expect(coralish).toBe(false)
  })

  it('escapes XML-special characters in titles', async () => {
    const base = await fixtureImage()
    const out = await renderAdCreative(
      base,
      { title: '<Kampanya> & "Fırsat" Ürünü' },
      '1:1'
    )
    const meta = await sharp(out.data).metadata()
    expect(meta.width).toBe(1080) // no crash → escaping worked
  })
})

describe('renderTextOverlayPng — satori variant', () => {
  it('produces a transparent PNG overlay with the text paths', async () => {
    const png = await renderTextOverlayPng({ title: 'Test Başlık', priceText: '49,90 TL' }, '1:1')
    const meta = await sharp(png).metadata()
    expect(meta.width).toBe(1080)
    expect(meta.format).toBe('png')
    expect(png.length).toBeGreaterThan(10_000) // embedded glyph paths
  })
})

describe('AD_FORMAT_SIZES', () => {
  it('exposes 1:1 and 4:5 sizes only', () => {
    expect(Object.keys(AD_FORMAT_SIZES).sort()).toEqual(['1:1', '4:5'])
    expect(AD_FORMAT_SIZES['1:1'].width).toBe(1080)
    expect(AD_FORMAT_SIZES['4:5'].height).toBe(1350)
  })
})
