// SERVER-ONLY: AI provider configuration.
//
// This module must only be imported from server code (route handlers, server
// components). It reads non-public environment variables, which Next.js never
// inlines into client bundles — as long as no AI_* variable is ever renamed
// with the public/browser-inlined prefix (guarded by a unit test).
//
// Contract (Phase 2.6.1):
//   AI_TEXT_PROVIDER  → 'nvidia-nim' | 'openai' | 'gemini' | 'custom'
//   AI_TEXT_API_KEY   → provider API key (server-side only)
//   AI_TEXT_BASE_URL  → OpenAI-compatible base URL, e.g.
//                       nvidia-nim: https://integrate.api.nvidia.com/v1
//                       gemini:     https://generativelanguage.googleapis.com/v1beta/openai
//                       openai:     https://api.openai.com/v1
//   AI_TEXT_MODEL     → model id, e.g. meta/llama-3.3-70b-instruct
//   AI_TEXT_TIMEOUT_MS → optional, default 30000 (clamped to 120000)

export type AiProviderId = 'nvidia-nim' | 'openai' | 'gemini' | 'cloudflare' | 'custom'

export const AI_PROVIDER_IDS: readonly AiProviderId[] = [
  'nvidia-nim',
  'openai',
  'gemini',
  'cloudflare',
  'custom',
] as const

export const AI_TEXT_DEFAULT_TIMEOUT_MS = 30_000
export const AI_TEXT_MAX_TIMEOUT_MS = 120_000

export interface AiTextConfig {
  provider: AiProviderId
  baseUrl: string
  apiKey: string
  model: string
  timeoutMs: number
  maxRetries: number
  /** Provider-specific body fields merged into every request (optional). */
  extraBody?: Record<string, unknown>
}

/** Thrown when the AI environment configuration is missing or invalid. */
export class AiConfigError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AiConfigError'
  }
}

const MISSING_PREFIX = 'AI metin sağlayıcısı yapılandırılmamış:'

function requireEnv(env: Record<string, string | undefined>, key: string): string {
  const value = env[key]?.trim()
  if (!value) {
    throw new AiConfigError(`${MISSING_PREFIX} ${key} zorunlu. Lütfen sunucu ortam değişkenlerini tamamlayın.`)
  }
  return value
}

function parseProvider(raw: string): AiProviderId {
  const value = raw.trim().toLowerCase()
  if (!(AI_PROVIDER_IDS as readonly string[]).includes(value)) {
    throw new AiConfigError(
      `Geçersiz AI_TEXT_PROVIDER değeri: "${raw}". İzin verilen değerler: ${AI_PROVIDER_IDS.join(', ')}.`
    )
  }
  return value as AiProviderId
}

function parseBaseUrl(raw: string): string {
  let url: URL
  try {
    url = new URL(raw.trim())
  } catch {
    throw new AiConfigError(
      `Geçersiz AI_TEXT_BASE_URL değeri: "${raw}". Tam bir URL girin (örn. https://integrate.api.nvidia.com/v1).`
    )
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new AiConfigError(
      `Geçersiz AI_TEXT_BASE_URL protokolü: "${url.protocol}". Yalnızca http/https desteklenir.`
    )
  }
  return raw.trim().replace(/\/+$/, '')
}

function parseTimeoutMs(raw: string | undefined): number {
  if (raw === undefined || raw.trim() === '') return AI_TEXT_DEFAULT_TIMEOUT_MS
  const value = Number(raw)
  if (!Number.isFinite(value) || value <= 0) {
    throw new AiConfigError(
      `Geçersiz AI_TEXT_TIMEOUT_MS değeri: "${raw}". Pozitif bir sayı girin (örn. 30000).`
    )
  }
  return Math.min(Math.trunc(value), AI_TEXT_MAX_TIMEOUT_MS)
}

/**
 * Reads and validates the AI text provider configuration from the given env
 * (defaults to process.env). Throws AiConfigError with a clear Turkish
 * message when a variable is missing or invalid.
 */
function parseExtraBody(raw: string | undefined): Record<string, unknown> | undefined {
  if (raw === undefined || raw.trim() === '') return undefined
  try {
    const parsed = JSON.parse(raw) as unknown
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      throw new AiConfigError(
        'Geçersiz AI_TEXT_EXTRA_BODY değeri: bir JSON nesnesi olmalı (örn. {"chat_template_kwargs":{"enable_thinking":false}}).'
      )
    }
    return parsed as Record<string, unknown>
  } catch (error) {
    if (error instanceof AiConfigError) throw error
    throw new AiConfigError(
      'Geçersiz AI_TEXT_EXTRA_BODY değeri: JSON çözümlenemedi. Örnek: {"chat_template_kwargs":{"enable_thinking":false}}'
    )
  }
}

export function getAiTextConfig(env: Record<string, string | undefined> = process.env): AiTextConfig {
  const provider = parseProvider(requireEnv(env, 'AI_TEXT_PROVIDER'))
  const apiKey = requireEnv(env, 'AI_TEXT_API_KEY')
  const baseUrl = parseBaseUrl(requireEnv(env, 'AI_TEXT_BASE_URL'))
  const model = requireEnv(env, 'AI_TEXT_MODEL')
  const timeoutMs = parseTimeoutMs(env['AI_TEXT_TIMEOUT_MS'])
  const extraBody = parseExtraBody(env['AI_TEXT_EXTRA_BODY'])

  return {
    provider,
    baseUrl,
    apiKey,
    model,
    timeoutMs,
    extraBody,
    // Phase 2.6.1 contract: at most one controlled retry on 429/5xx.
    maxRetries: 1,
  }
}

// ---------------------------------------------------------------------------
// Usage & cost guardrails (all overridable via env, clamped to safe ranges)
// ---------------------------------------------------------------------------

export interface AiGenerationLimits {
  /** Completed+failed jobs a user may start per calendar day. */
  maxJobsPerDayPerUser: number
  /** Concurrent pending/processing jobs a user may have. */
  maxActiveJobsPerUser: number
  /** Total attempts (create + retries) allowed per job. */
  maxAttempts: number
  /** Maximum user prompt length in characters. */
  maxPromptChars: number
  /** Maximum output tokens per generation. */
  maxOutputTokens: number
}

interface IntEnvSpec {
  key: string
  defaultValue: number
  min: number
  max: number
}

function parseIntEnv(env: Record<string, string | undefined>, spec: IntEnvSpec): number {
  const raw = env[spec.key]?.trim()
  if (raw === undefined || raw === '') return spec.defaultValue
  const value = Number(raw)
  if (!Number.isFinite(value)) {
    throw new AiConfigError(
      `Geçersiz ${spec.key} değeri: "${raw}". Pozitif bir sayı girin (örn. ${spec.defaultValue}).`
    )
  }
  return Math.min(Math.max(Math.trunc(value), spec.min), spec.max)
}

/**
 * Usage and cost protection limits. Non-numeric values fail with a clear
 * error; numeric values are clamped into the documented safe range.
 */
export function getAiGenerationLimits(env: Record<string, string | undefined> = process.env): AiGenerationLimits {
  return {
    maxJobsPerDayPerUser: parseIntEnv(env, {
      key: 'AI_MAX_JOBS_PER_DAY_PER_USER',
      defaultValue: 20,
      min: 1,
      max: 500,
    }),
    maxActiveJobsPerUser: parseIntEnv(env, {
      key: 'AI_MAX_ACTIVE_JOBS_PER_USER',
      defaultValue: 3,
      min: 1,
      max: 20,
    }),
    maxAttempts: parseIntEnv(env, {
      key: 'AI_MAX_ATTEMPTS',
      defaultValue: 3,
      min: 1,
      max: 5,
    }),
    maxPromptChars: parseIntEnv(env, {
      key: 'AI_MAX_PROMPT_CHARS',
      defaultValue: 4000,
      min: 100,
      max: 32_000,
    }),
    maxOutputTokens: parseIntEnv(env, {
      key: 'AI_MAX_OUTPUT_TOKENS',
      defaultValue: 1024,
      min: 64,
      max: 2048,
    }),
  }
}
