import { describe, it, expect } from 'vitest'
import { t, translations, type Locale } from './i18n'

describe('translation function', () => {
  it('returns Turkish translation for existing key', () => {
    expect(t('tr', 'hero.headline')).toBe(
      'Fotoğrafınızdan profesyonel Instagram Reels\'i.'
    )
  })

  it('returns English translation for existing key', () => {
    expect(t('en', 'hero.headline')).toBe(
      'Professional Instagram Reels from your photo.'
    )
  })

  it('returns the key itself when not found in any locale', () => {
    expect(t('en', 'nonexistent.key' as any)).toBe('nonexistent.key')
  })

  it('Turkish and English have the same set of keys', () => {
    const trKeys = Object.keys(translations.tr).sort()
    const enKeys = Object.keys(translations.en).sort()
    expect(enKeys).toEqual(trKeys)
  })

  it('all Turkish values are non-empty strings', () => {
    for (const [key, value] of Object.entries(translations.tr)) {
      expect(typeof value).toBe('string')
      expect(value.length).toBeGreaterThan(0)
      expect(value).not.toBe(key)
    }
  })

  it('all English values are non-empty strings', () => {
    for (const [key, value] of Object.entries(translations.en)) {
      expect(typeof value).toBe('string')
      expect(value.length).toBeGreaterThan(0)
      expect(value).not.toBe(key)
    }
  })

  it('supports both locales for all defined keys', () => {
    const locales: Locale[] = ['en', 'tr']
    for (const locale of locales) {
      expect(t(locale, 'hero.headline')).toBeTruthy()
      expect(t(locale, 'cta.getStarted')).toBeTruthy()
      expect(t(locale, 'features.title')).toBeTruthy()
      expect(t(locale, 'faq.title')).toBeTruthy()
      expect(t(locale, 'footer.copyright')).toBeTruthy()
    }
  })

  it('Turkish hero headline contains expected words', () => {
    const headline = t('tr', 'hero.headline')
    expect(headline).toContain('Fotoğraf')
    expect(headline).toContain('Reels')
  })

  it('English hero headline contains expected words', () => {
    const headline = t('en', 'hero.headline')
    expect(headline).toContain('photo')
    expect(headline).toContain('Reels')
  })
})
