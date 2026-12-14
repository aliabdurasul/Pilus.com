import { describe, it, expect } from 'vitest'
import { formatNumber, formatLargeNumber } from './utils'

describe('formatNumber', () => {
  it('formats numbers in English locale', () => {
    expect(formatNumber(1000000, 'en')).toBe('1,000,000')
  })

  it('formats numbers in Turkish locale', () => {
    expect(formatNumber(1000000, 'tr')).toBe('1.000.000')
  })

  it('handles zero', () => {
    expect(formatNumber(0, 'en')).toBe('0')
  })
})

describe('formatLargeNumber', () => {
  it('formats large numbers compactly in English', () => {
    expect(formatLargeNumber(2500000, 'en')).toBe('2.5M')
  })

  it('formats large numbers compactly in Turkish', () => {
    const result = formatLargeNumber(2500000, 'tr')
    expect(result).toMatch(/2,5\s?(M|Mn)/)
  })

  it('handles small numbers', () => {
    expect(formatLargeNumber(500, 'en')).toBe('500')
  })
})
