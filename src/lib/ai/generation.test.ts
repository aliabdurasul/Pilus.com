import { describe, expect, it } from 'vitest'
import { AiConfigError, getAiGenerationLimits } from './config'
import { AiTextError } from './text-client'
import {
  canRetryJob,
  isProcessingStale,
  sanitizeGenerationError,
  validateGeneratedContent,
  validateGenerationPayload,
} from './generation-service'

describe('validateGeneratedContent', () => {
  it('accepts clean Turkish content', () => {
    expect(validateGeneratedContent('Bugün kahveniz %20 indirimli! ☕')).toEqual({ ok: true, reason: null })
  })

  it('rejects unresolved [FİYAT]-style placeholders', () => {
    expect(validateGeneratedContent('Bugün [FİYAT] indirim!').reason).toBe('placeholder')
    expect(validateGeneratedContent('Kampanya: [KAMPANYA ADI]').reason).toBe('placeholder')
  })

  it('rejects mojibake and replacement characters', () => {
    expect(validateGeneratedContent('Kahveniz Ä±ndirimli').reason).toBe('mojibake')
    expect(validateGeneratedContent('Kahveniz \uFFFDindirimli').reason).toBe('mojibake')
  })

  it('rejects unrelated script leakage', () => {
    expect(validateGeneratedContent('Привет discount').reason).toBe('foreign_script')
    expect(validateGeneratedContent('折扣 discount').reason).toBe('foreign_script')
  })

  it('rejects empty content', () => {
    expect(validateGeneratedContent('   ').reason).toBe('empty')
    expect(validateGeneratedContent(null).reason).toBe('empty')
  })

  it('does not flag ordinary brackets or lowercase text', () => {
    expect(validateGeneratedContent("Hafta içi 12:30'da buluşalım [bkz. menü]")).toEqual({ ok: true, reason: null })
  })

  it('does not flag time ranges and numeric brackets', () => {
    expect(validateGeneratedContent('Kampanya [10:30-12:00] arası geçerlidir.').reason).toBeNull()
    expect(validateGeneratedContent('[2024] yenilikleriyle karşınızdayız.').reason).toBeNull()
    expect(validateGeneratedContent('[3+1] kampanyası başladı.').reason).toBeNull()
  })

  it('still flags letter-based placeholders in mixed forms', () => {
    expect(validateGeneratedContent('[URUN_1] tanıtım metni').reason).toBe('placeholder')
    expect(validateGeneratedContent('[Ürün Adı] için içerik hazırlandı.').reason).toBe('placeholder')
    expect(validateGeneratedContent('Fiyat: [FİYAT TL]').reason).toBe('placeholder')
  })
})

describe('validateGenerationPayload', () => {
  it('accepts a plain prompt and trims it', () => {
    const result = validateGenerationPayload({ prompt: '  kahve dükkanı için caption  ' }, 4000, 1024)
    expect(result).toEqual({ ok: true, value: { prompt: 'kahve dükkanı için caption' } })
  })

  it('accepts optional maxTokens and temperature within range', () => {
    const result = validateGenerationPayload(
      { prompt: 'metin', maxTokens: 512, temperature: 1.5 },
      4000,
      1024
    )
    expect(result.ok && result.value.maxTokens).toBe(512)
    expect(result.ok && result.value.temperature).toBe(1.5)
  })

  it('rejects non-object and null input', () => {
    expect(validateGenerationPayload(null, 4000, 1024).ok).toBe(false)
    expect(validateGenerationPayload('metin', 4000, 1024).ok).toBe(false)
    expect(validateGenerationPayload([1, 2], 4000, 1024).ok).toBe(false)
  })

  it('rejects an empty prompt', () => {
    const result = validateGenerationPayload({ prompt: '   ' }, 4000, 1024)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toMatch(/prompt/)
  })

  it('rejects prompts over the character limit', () => {
    const result = validateGenerationPayload({ prompt: 'a'.repeat(4001) }, 4000, 1024)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toMatch(/çok uzun/)
  })

  it('rejects invalid maxTokens and temperature', () => {
    expect(validateGenerationPayload({ prompt: 'x', maxTokens: 0 }, 4000, 1024).ok).toBe(false)
    expect(validateGenerationPayload({ prompt: 'x', maxTokens: 2049 }, 4000, 1024).ok).toBe(false)
    expect(validateGenerationPayload({ prompt: 'x', maxTokens: 1.5 }, 4000, 1024).ok).toBe(false)
    expect(validateGenerationPayload({ prompt: 'x', temperature: 3 }, 4000, 1024).ok).toBe(false)
    expect(validateGenerationPayload({ prompt: 'x', temperature: 'yüksek' }, 4000, 1024).ok).toBe(false)
  })
})

describe('canRetryJob', () => {
  const maxAttempts = 3

  it('allows retrying a failed job with attempts left', () => {
    expect(canRetryJob({ status: 'failed', attempt: 1 }, maxAttempts)).toBe(true)
    expect(canRetryJob({ status: 'failed', attempt: 2 }, maxAttempts)).toBe(true)
  })

  it('blocks retries when the attempt budget is exhausted', () => {
    expect(canRetryJob({ status: 'failed', attempt: 3 }, maxAttempts)).toBe(false)
  })

  it('blocks retries for non-failed statuses', () => {
    expect(canRetryJob({ status: 'completed', attempt: 1 }, maxAttempts)).toBe(false)
    expect(canRetryJob({ status: 'pending', attempt: 1 }, maxAttempts)).toBe(false)
    expect(canRetryJob({ status: 'processing', attempt: 1 }, maxAttempts)).toBe(false)
  })
})

describe('isProcessingStale', () => {
  const now = Date.parse('2026-12-27T12:00:00Z')

  it('flags processing jobs older than the threshold', () => {
    const job = { status: 'processing', started_at: '2026-12-27T11:40:00Z' } // 20 min old
    expect(isProcessingStale(job, now, 10 * 60 * 1000)).toBe(true)
  })

  it('does not flag fresh processing jobs', () => {
    const job = { status: 'processing', started_at: '2026-12-27T11:59:00Z' } // 1 min old
    expect(isProcessingStale(job, now, 10 * 60 * 1000)).toBe(false)
  })

  it('ignores non-processing jobs and missing timestamps', () => {
    expect(isProcessingStale({ status: 'completed', started_at: '2026-12-27T11:00:00Z' }, now)).toBe(false)
    expect(isProcessingStale({ status: 'processing', started_at: null }, now)).toBe(false)
    expect(isProcessingStale({ status: 'processing', started_at: 'garbage' }, now)).toBe(false)
  })
})

describe('sanitizeGenerationError', () => {
  it('keeps AiTextError code and Turkish message', () => {
    const error = new AiTextError('AI sağlayıcısı 30 saniye içinde yanıt vermedi.', { code: 'timeout' })
    expect(sanitizeGenerationError(error)).toEqual({
      code: 'timeout',
      message: 'AI sağlayıcısı 30 saniye içinde yanıt vermedi.',
    })
  })

  it('maps configuration errors to a generic client-safe message', () => {
    const result = sanitizeGenerationError(new AiConfigError('AI_TEXT_API_KEY zorunlu.'))
    expect(result.code).toBe('not_configured')
    expect(result.message).not.toContain('AI_TEXT_API_KEY')
  })

  it('maps unknown errors to a generic message without internal details', () => {
    const result = sanitizeGenerationError(new Error('internal stack with nvapi-secret-value'))
    expect(result.code).toBe('provider_error')
    expect(result.message).toBe('İçerik üretilemedi. Lütfen tekrar deneyin.')
    expect(result.message).not.toContain('nvapi')
  })
})

describe('getAiGenerationLimits', () => {
  it('returns documented defaults', () => {
    const limits = getAiGenerationLimits({})
    expect(limits).toEqual({
      maxJobsPerDayPerUser: 20,
      maxActiveJobsPerUser: 3,
      maxAttempts: 3,
      maxPromptChars: 4000,
      maxOutputTokens: 1024,
    })
  })

  it('clamps values into the safe range', () => {
    const limits = getAiGenerationLimits({
      AI_MAX_JOBS_PER_DAY_PER_USER: '10000',
      AI_MAX_ACTIVE_JOBS_PER_USER: '0',
      AI_MAX_ATTEMPTS: '50',
      AI_MAX_PROMPT_CHARS: '1',
      AI_MAX_OUTPUT_TOKENS: '999999',
    })
    expect(limits.maxJobsPerDayPerUser).toBe(500)
    expect(limits.maxActiveJobsPerUser).toBe(1)
    expect(limits.maxAttempts).toBe(5)
    expect(limits.maxPromptChars).toBe(100)
    expect(limits.maxOutputTokens).toBe(2048)
  })

  it('throws a clear error for non-numeric values', () => {
    expect(() => getAiGenerationLimits({ AI_MAX_JOBS_PER_DAY_PER_USER: 'çok' })).toThrow(AiConfigError)
    expect(() => getAiGenerationLimits({ AI_MAX_JOBS_PER_DAY_PER_USER: 'çok' })).toThrow(
      /AI_MAX_JOBS_PER_DAY_PER_USER/
    )
  })
})
