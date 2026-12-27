// SERVER-ONLY: OpenAI-compatible Chat Completions client.
//
// Works with any provider exposing the OpenAI Chat Completions shape:
// NVIDIA NIM (build.nvidia.com), Gemini OpenAI-compatibility endpoint,
// OpenAI itself, or a custom gateway — selected purely via AiTextConfig.
// No SDK dependency: plain fetch with timeout, one controlled retry on
// 429/5xx, JSON mode and typed Turkish error handling.

import { getAiTextConfig, type AiTextConfig } from './config'

export type AiTextErrorCode =
  | 'not_configured'
  | 'timeout'
  | 'rate_limited'
  | 'provider_error'
  | 'network'
  | 'invalid_response'

export class AiTextError extends Error {
  readonly code: AiTextErrorCode
  readonly status?: number
  readonly retryable: boolean

  constructor(
    message: string,
    options: { code: AiTextErrorCode; status?: number; retryable?: boolean; cause?: unknown } = {
      code: 'provider_error',
    }
  ) {
    super(message)
    this.name = 'AiTextError'
    this.code = options.code
    this.status = options.status
    this.retryable = options.retryable ?? false
    if (options.cause !== undefined) this.cause = options.cause
  }
}

export interface AiTextMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface AiTextRequest {
  messages: AiTextMessage[]
  /** Ask the provider for a JSON object response (response_format). */
  jsonMode?: boolean
  temperature?: number
  maxTokens?: number
  /**
   * Provider-specific body fields merged into the request (provider-agnostic
   * escape hatch). Example for NVIDIA reasoning models:
   *   { chat_template_kwargs: { enable_thinking: false } }
   */
  extra?: Record<string, unknown>
  /** Optional caller-side cancellation signal. */
  signal?: AbortSignal
}

export interface AiTextUsage {
  promptTokens: number
  completionTokens: number
  totalTokens: number
}

export interface AiTextResult {
  content: string
  model: string
  finishReason?: string
  usage?: AiTextUsage
}

const DEFAULT_RETRY_BASE_DELAY_MS = 500
const MAX_RETRY_DELAY_MS = 5_000

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'))
      return
    }
    const timer = setTimeout(resolve, ms)
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer)
        reject(new DOMException('Aborted', 'AbortError'))
      },
      { once: true }
    )
  })
}

function parseRetryAfterMs(value: string | null): number | null {
  if (!value) return null
  const seconds = Number(value)
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.min(seconds * 1000, MAX_RETRY_DELAY_MS)
  }
  return null
}

function extractProviderErrorMessage(body: string): string | undefined {
  try {
    const parsed = JSON.parse(body) as { error?: { message?: string }; message?: string }
    return parsed.error?.message ?? parsed.message
  } catch {
    return undefined
  }
}

/**
 * Calls the configured provider's /chat/completions endpoint.
 * Retries at most once on 429/5xx (honoring Retry-After when present).
 * Timeouts and other errors fail immediately with a typed AiTextError.
 */
export async function generateText(
  request: AiTextRequest,
  config: AiTextConfig = getAiTextConfig()
): Promise<AiTextResult> {
  const url = `${config.baseUrl}/chat/completions`
  const maxAttempts = 1 + config.maxRetries

  const body: Record<string, unknown> = {
    model: config.model,
    messages: request.messages,
  }
  if (request.temperature !== undefined) body.temperature = request.temperature
  if (request.maxTokens !== undefined) body.max_tokens = request.maxTokens
  if (request.jsonMode) body.response_format = { type: 'json_object' }
  if (request.extra) Object.assign(body, request.extra)

  let lastError: AiTextError | undefined
  let retryDelayMs: number | null = null

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), config.timeoutMs)
    const onExternalAbort = () => controller.abort()
    request.signal?.addEventListener('abort', onExternalAbort, { once: true })

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${config.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      })

      if (!response.ok) {
        const errorBody = await response.text().catch(() => '')
        const providerMessage = extractProviderErrorMessage(errorBody)

        if (response.status === 429) {
          retryDelayMs = parseRetryAfterMs(response.headers.get('Retry-After'))
          lastError = new AiTextError(
            `AI sağlayıcısı istek sınırına ulaştı (429). Kısa süre sonra tekrar deneyin.${providerMessage ? ` Sağlayıcı mesajı: ${providerMessage}` : ''}`,
            { code: 'rate_limited', status: 429, retryable: true }
          )
        } else if (response.status >= 500) {
          lastError = new AiTextError(
            `AI sağlayıcısında sunucu hatası oluştu (${response.status}).${providerMessage ? ` Sağlayıcı mesajı: ${providerMessage}` : ''}`,
            { code: 'provider_error', status: response.status, retryable: true }
          )
        } else {
          // 4xx (invalid key, bad request, model not found...) — do not retry.
          throw new AiTextError(
            `AI sağlayıcısı isteği reddetti (${response.status}).${providerMessage ? ` Sağlayıcı mesajı: ${providerMessage}` : ''}`,
            { code: 'provider_error', status: response.status, retryable: false }
          )
        }
      } else {
        const raw = await response.text().catch(() => '')
        let parsed: {
          choices?: Array<{ message?: { content?: string }; finish_reason?: string }>
          model?: string
          usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number }
        }
        try {
          parsed = JSON.parse(raw)
        } catch {
          throw new AiTextError('AI sağlayıcısı geçersiz bir yanıt döndürdü (JSON okunamadı).', {
            code: 'invalid_response',
            status: response.status,
          })
        }

        const content = parsed.choices?.[0]?.message?.content
        if (typeof content !== 'string' || content.trim() === '') {
          // Reasoning models can spend the whole token budget thinking
          // (finish_reason "length") before writing any visible content.
          if (parsed.choices?.[0]?.finish_reason === 'length') {
            throw new AiTextError(
              'Yanıt için token bütçesi yetersiz. max_tokens değerini artırıp tekrar deneyin.',
              { code: 'invalid_response', status: response.status }
            )
          }
          throw new AiTextError('AI sağlayıcısı boş bir yanıt döndürdü. Lütfen tekrar deneyin.', {
            code: 'invalid_response',
            status: response.status,
          })
        }

        const usage = parsed.usage
        return {
          content,
          model: parsed.model ?? config.model,
          finishReason: parsed.choices?.[0]?.finish_reason,
          usage: usage
            ? {
                promptTokens: usage.prompt_tokens ?? 0,
                completionTokens: usage.completion_tokens ?? 0,
                totalTokens: usage.total_tokens ?? 0,
              }
            : undefined,
        }
      }
    } catch (error) {
      if (error instanceof AiTextError) {
        if (!error.retryable) throw error
        lastError = error
      } else if (error instanceof DOMException && error.name === 'AbortError') {
        if (request.signal?.aborted) {
          throw new AiTextError('AI isteği iptal edildi.', { code: 'network', retryable: false })
        }
        throw new AiTextError(
          `AI sağlayıcısı ${Math.round(config.timeoutMs / 1000)} saniye içinde yanıt vermedi. Lütfen tekrar deneyin.`,
          { code: 'timeout', retryable: false, cause: error }
        )
      } else {
        throw new AiTextError('AI sağlayıcısına ulaşılamadı. Bağlantınızı kontrol edip tekrar deneyin.', {
          code: 'network',
          retryable: false,
          cause: error,
        })
      }
    } finally {
      clearTimeout(timeout)
      request.signal?.removeEventListener('abort', onExternalAbort)
    }

    if (attempt < maxAttempts) {
      await sleep(retryDelayMs ?? DEFAULT_RETRY_BASE_DELAY_MS * attempt, request.signal).catch(() => {
        throw new AiTextError('AI isteği iptal edildi.', { code: 'network', retryable: false })
      })
    }
  }

  throw (
    lastError ??
    new AiTextError('AI sağlayıcısı beklenmeyen bir şekilde yanıt vermedi.', { code: 'provider_error' })
  )
}

/**
 * Extracts and parses a JSON object from a model response. Handles the
 * common case of models wrapping JSON in markdown code fences even in JSON
 * mode. Throws AiTextError('invalid_response') when no JSON object is found.
 */
export function extractJsonContent<T = unknown>(result: { content: string }): T {
  let text = result.content.trim()
  const fenceMatch = text.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/)
  if (fenceMatch) {
    text = fenceMatch[1].trim()
  }

  try {
    return JSON.parse(text) as T
  } catch (error) {
    throw new AiTextError('AI yanıtı beklenen JSON biçiminde değildi. Lütfen tekrar deneyin.', {
      code: 'invalid_response',
      cause: error,
    })
  }
}
