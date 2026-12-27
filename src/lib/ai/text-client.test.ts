import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AiConfigError, getAiTextConfig, type AiTextConfig } from './config'
import { AiTextError, extractJsonContent, generateText } from './text-client'

const VALID_ENV: Record<string, string> = {
  AI_TEXT_PROVIDER: 'nvidia-nim',
  AI_TEXT_API_KEY: 'nvapi-test-key',
  AI_TEXT_BASE_URL: 'https://integrate.api.nvidia.com/v1/',
  AI_TEXT_MODEL: 'meta/llama-3.3-70b-instruct',
}

const TEST_CONFIG: AiTextConfig = {
  provider: 'openai',
  baseUrl: 'https://provider.test/v1',
  apiKey: 'test-key-123',
  model: 'test-model',
  timeoutMs: 200,
  maxRetries: 1,
}

const OK_BODY = {
  choices: [{ message: { content: 'Merhaba PILUS' }, finish_reason: 'stop' }],
  model: 'test-model',
  usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 },
}

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(typeof body === 'string' ? body : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  })
}

/** Mock fetch that resolves queued handlers in order. */
function queueFetch(handlers: Array<(call: number) => Response | Promise<Response>>) {
  let call = 0
  const mock = vi.fn((_url: string | URL, _init?: RequestInit) => {
    const handler = handlers[Math.min(call, handlers.length - 1)]
    call += 1
    return Promise.resolve(handler(call))
  })
  vi.stubGlobal('fetch', mock)
  return mock
}

beforeEach(() => {
  vi.restoreAllMocks()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('getAiTextConfig', () => {
  it('parses a valid configuration and normalizes the base URL', () => {
    const config = getAiTextConfig(VALID_ENV)
    expect(config).toEqual({
      provider: 'nvidia-nim',
      baseUrl: 'https://integrate.api.nvidia.com/v1',
      apiKey: 'nvapi-test-key',
      model: 'meta/llama-3.3-70b-instruct',
      timeoutMs: 30000,
      maxRetries: 1,
    })
  })

  it('throws a clear error when the provider is missing', () => {
    expect(() => getAiTextConfig({ ...VALID_ENV, AI_TEXT_PROVIDER: undefined })).toThrow(AiConfigError)
    expect(() => getAiTextConfig({ ...VALID_ENV, AI_TEXT_PROVIDER: undefined })).toThrow(/AI_TEXT_PROVIDER/)
  })

  it('throws for an unknown provider value', () => {
    expect(() => getAiTextConfig({ ...VALID_ENV, AI_TEXT_PROVIDER: 'chatgpt' })).toThrow(
      /Geçersiz AI_TEXT_PROVIDER/
    )
  })

  it('throws when the API key is missing or blank', () => {
    expect(() => getAiTextConfig({ ...VALID_ENV, AI_TEXT_API_KEY: undefined })).toThrow(/AI_TEXT_API_KEY/)
    expect(() => getAiTextConfig({ ...VALID_ENV, AI_TEXT_API_KEY: '   ' })).toThrow(/AI_TEXT_API_KEY/)
  })

  it('throws when the base URL is missing or malformed', () => {
    expect(() => getAiTextConfig({ ...VALID_ENV, AI_TEXT_BASE_URL: undefined })).toThrow(/AI_TEXT_BASE_URL/)
    expect(() => getAiTextConfig({ ...VALID_ENV, AI_TEXT_BASE_URL: 'not-a-url' })).toThrow(
      /Geçersiz AI_TEXT_BASE_URL/
    )
    expect(() => getAiTextConfig({ ...VALID_ENV, AI_TEXT_BASE_URL: 'ftp://x.test/v1' })).toThrow(
      /protokolü/
    )
  })

  it('throws when the model is missing', () => {
    expect(() => getAiTextConfig({ ...VALID_ENV, AI_TEXT_MODEL: undefined })).toThrow(/AI_TEXT_MODEL/)
  })

  it('throws for a non-numeric timeout and clamps oversized values', () => {
    expect(() => getAiTextConfig({ ...VALID_ENV, AI_TEXT_TIMEOUT_MS: 'abc' })).toThrow(
      /Geçersiz AI_TEXT_TIMEOUT_MS/
    )
    expect(getAiTextConfig({ ...VALID_ENV, AI_TEXT_TIMEOUT_MS: '500000' }).timeoutMs).toBe(120000)
  })

  it('does not read any NEXT_PUBLIC variable for AI configuration', () => {
    const withTrap = { ...VALID_ENV, NEXT_PUBLIC_AI_TEXT_API_KEY: 'should-not-be-read' }
    const config = getAiTextConfig(withTrap)
    expect(config.apiKey).toBe('nvapi-test-key')
  })
})

describe('generateText — successful responses', () => {
  it('sends the OpenAI-compatible request and maps the response', async () => {
    const mock = queueFetch([() => jsonResponse(OK_BODY)])

    const result = await generateText(
      {
        messages: [
          { role: 'system', content: 'Sen bir pazarlama asistanısın.' },
          { role: 'user', content: 'Ürün açıklaması yaz.' },
        ],
        temperature: 0.7,
        maxTokens: 500,
      },
      TEST_CONFIG
    )

    expect(result.content).toBe('Merhaba PILUS')
    expect(result.model).toBe('test-model')
    expect(result.finishReason).toBe('stop')
    expect(result.usage).toEqual({ promptTokens: 10, completionTokens: 5, totalTokens: 15 })

    expect(mock).toHaveBeenCalledTimes(1)
    const [url, init] = mock.mock.calls[0]
    expect(url).toBe('https://provider.test/v1/chat/completions')
    expect((init?.headers as Record<string, string>).Authorization).toBe('Bearer test-key-123')
    const body = JSON.parse(init?.body as string)
    expect(body.model).toBe('test-model')
    expect(body.messages).toHaveLength(2)
    expect(body.temperature).toBe(0.7)
    expect(body.max_tokens).toBe(500)
    expect(body.response_format).toBeUndefined()
  })

  it('enables JSON mode when requested', async () => {
    const mock = queueFetch([() => jsonResponse(OK_BODY)])
    await generateText({ messages: [{ role: 'user', content: 'JSON döndür.' }], jsonMode: true }, TEST_CONFIG)
    const body = JSON.parse(mock.mock.calls[0][1]?.body as string)
    expect(body.response_format).toEqual({ type: 'json_object' })
  })
})

describe('generateText — timeout', () => {
  it('fails with a typed timeout error and does not retry', async () => {
    const slowFetch = vi.fn(
      (_url: string | URL, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), {
            once: true,
          })
        })
    )
    vi.stubGlobal('fetch', slowFetch)

    await expect(
      generateText({ messages: [{ role: 'user', content: 'selam' }] }, { ...TEST_CONFIG, timeoutMs: 25 })
    ).rejects.toMatchObject({ code: 'timeout', retryable: false })

    expect(slowFetch).toHaveBeenCalledTimes(1)
  })
})

describe('generateText — 429 retry behavior', () => {
  it('retries once after a 429 and succeeds', async () => {
    const mock = queueFetch([
      () => jsonResponse({ error: { message: 'Rate limit exceeded' } }, 429, { 'Retry-After': '0' }),
      () => jsonResponse(OK_BODY),
    ])

    const result = await generateText(
      { messages: [{ role: 'user', content: 'caption yaz' }] },
      TEST_CONFIG
    )

    expect(result.content).toBe('Merhaba PILUS')
    expect(mock).toHaveBeenCalledTimes(2)
  })

  it('throws rate_limited when both attempts return 429', async () => {
    const mock = queueFetch([
      () => jsonResponse({ error: { message: 'Slow down' } }, 429, { 'Retry-After': '0' }),
      () => jsonResponse({ error: { message: 'Slow down' } }, 429, { 'Retry-After': '0' }),
    ])

    const promise = generateText({ messages: [{ role: 'user', content: 'caption yaz' }] }, TEST_CONFIG)
    await expect(promise).rejects.toMatchObject({ code: 'rate_limited', retryable: true })
    expect(mock).toHaveBeenCalledTimes(2)
  })
})

describe('generateText — 5xx error handling', () => {
  it('retries once after a 500 and succeeds', async () => {
    const mock = queueFetch([() => jsonResponse({ error: { message: 'upstream down' } }, 500), () => jsonResponse(OK_BODY)])

    const result = await generateText({ messages: [{ role: 'user', content: 'metin' }] }, TEST_CONFIG)
    expect(result.content).toBe('Merhaba PILUS')
    expect(mock).toHaveBeenCalledTimes(2)
  })

  it('throws provider_error when 5xx persists on both attempts', async () => {
    const mock = queueFetch([() => jsonResponse({ error: { message: 'still down' } }, 503), () => jsonResponse({ error: { message: 'still down' } }, 503)])

    await expect(
      generateText({ messages: [{ role: 'user', content: 'metin' }] }, TEST_CONFIG)
    ).rejects.toMatchObject({ code: 'provider_error', status: 503, retryable: true })
    expect(mock).toHaveBeenCalledTimes(2)
  })
})

describe('generateText — non-retryable 4xx errors', () => {
  it('fails immediately on 400 without retrying', async () => {
    const mock = queueFetch([() => jsonResponse({ error: { message: 'bad request shape' } }, 400)])

    await expect(
      generateText({ messages: [{ role: 'user', content: 'metin' }] }, TEST_CONFIG)
    ).rejects.toMatchObject({ code: 'provider_error', status: 400, retryable: false })
    expect(mock).toHaveBeenCalledTimes(1)
  })

  it('surfaces the provider message on 401 (invalid key)', async () => {
    queueFetch([() => jsonResponse({ error: { message: 'Invalid API key' } }, 401)])

    await expect(
      generateText({ messages: [{ role: 'user', content: 'metin' }] }, TEST_CONFIG)
    ).rejects.toThrow(/Invalid API key/)
  })

  it('never leaks the API key in thrown error messages', async () => {
    queueFetch([() => jsonResponse({ error: { message: 'denied' } }, 403)])

    const error = (await generateText(
      { messages: [{ role: 'user', content: 'metin' }] },
      TEST_CONFIG
    ).catch((e: unknown) => e)) as AiTextError
    expect(error).toBeInstanceOf(AiTextError)
    expect(error.message).not.toContain('test-key-123')
  })
})

describe('generateText — invalid responses', () => {
  it('throws invalid_response when the body is not JSON', async () => {
    queueFetch([() => new Response('not json at all', { status: 200 })])

    await expect(
      generateText({ messages: [{ role: 'user', content: 'metin' }] }, TEST_CONFIG)
    ).rejects.toMatchObject({ code: 'invalid_response' })
  })

  it('throws invalid_response when choices are missing or content is empty', async () => {
    queueFetch([() => jsonResponse({ choices: [] }), () => jsonResponse({ choices: [{ message: { content: '' } }] })])

    await expect(
      generateText({ messages: [{ role: 'user', content: 'metin' }] }, TEST_CONFIG)
    ).rejects.toMatchObject({ code: 'invalid_response' })
    await expect(
      generateText({ messages: [{ role: 'user', content: 'metin' }] }, TEST_CONFIG)
    ).rejects.toMatchObject({ code: 'invalid_response' })
  })
})

describe('extractJsonContent', () => {
  it('parses plain JSON content', () => {
    const result = { content: '{"caption":"harika","tags":["a"]}', model: 'm' }
    expect(extractJsonContent<{ caption: string }>(result)).toEqual({ caption: 'harika', tags: ['a'] })
  })

  it('parses JSON wrapped in markdown code fences', () => {
    const result = { content: '```json\n{"caption":"süper"}\n```', model: 'm' }
    expect(extractJsonContent<{ caption: string }>(result)).toEqual({ caption: 'süper' })
  })

  it('throws invalid_response when no JSON object exists', () => {
    const result = { content: 'bu bir düz metin cevabı', model: 'm' }
    expect(() => extractJsonContent(result)).toThrow(AiTextError)
    expect(() => extractJsonContent(result)).toThrow(/JSON/)
  })
})

describe('client bundle safety', () => {
  it('AI modules never reference NEXT_PUBLIC variables', async () => {
    const fs = await import('node:fs')
    const path = await import('node:path')
    const dir = path.join(process.cwd(), 'src', 'lib', 'ai')
    const files = fs.readdirSync(dir).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts'))
    expect(files.length).toBeGreaterThan(0)
    for (const file of files) {
      const source = fs.readFileSync(path.join(dir, file), 'utf8')
      expect(source, `${file} must not reference NEXT_PUBLIC variables`).not.toContain('NEXT_PUBLIC')
    }
  })
})
