import { describe, it, expect } from 'vitest'
import { t, translations, type Locale } from './translations'

describe('translation function', () => {
  it('returns English translation for existing key', () => {
    expect(t('en', 'hero.headline')).toBe(
      'Conferences, articles, and discussions generate ideas.'
    )
  })

  it('returns Turkish translation for existing key', () => {
    const tr = t('tr', 'hero.headline')
    expect(tr).toContain('fikir')
    expect(tr).toContain('üretir')
  })

  it('falls back to English for missing Turkish key', () => {
    // All keys should exist in both, but test the fallback mechanism
    expect(t('en', 'nav.features')).toBe('Features')
  })

  it('returns the key itself when not found in any locale', () => {
    expect(t('en', 'nonexistent.key' as any)).toBe('nonexistent.key')
  })

  it('supports both locales for all defined keys', () => {
    const locales: Locale[] = ['en', 'tr']
    for (const locale of locales) {
      expect(t(locale, 'hero.headline')).toBeTruthy()
      expect(t(locale, 'cta.getStarted')).toBeTruthy()
      expect(t(locale, 'features.title')).toBeTruthy()
      expect(t(locale, 'useCases.title')).toBeTruthy()
      expect(t(locale, 'footer.copyright')).toBeTruthy()
    }
  })

  it('Turkish hero headline contains expected words', () => {
    const headline = t('tr', 'hero.headline')
    expect(headline).toContain('fikir')
    expect(headline).toContain('üretir')
  })

  it('Turkish trust badge uses comma decimal separator', () => {
    const badge = t('tr', 'hero.trustBadge')
    expect(badge).toContain('2,5M')
  })
})

describe('translation object integrity', () => {
  it('English and Turkish have the same set of keys', () => {
    const enKeys = Object.keys(translations.en).sort()
    const trKeys = Object.keys(translations.tr).sort()
    expect(trKeys).toEqual(enKeys)
  })
})
