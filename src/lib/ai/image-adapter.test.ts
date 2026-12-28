import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ImageProviderError, runImageGeneration } from './image-adapter'
import type { ModelRegistration } from './model-registry'

beforeEach(() => {
  vi.stubEnv('CLOUDFLARE_API_TOKEN', 'cf-token-test')
  vi.stubEnv('CLOUDFLARE_ACCOUNT_ID', 'acc-123')
  vi.stubEnv('AI_IMAGE_TIMEOUT_MS', '120000')
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

const CF_MODEL: ModelRegistration = {
  key: 'cf-flux-2-klein-4b',
  provider: 'cloudflare',
  modelId: '@cf/black-forest-labs/flux-2-klein-4b',
  capabilities: ['image_generation', 'image_editing', 'background_replacement'],
  quality: 3,
  speed: 'fast',
  freeTier: true,
  enabled: true,
}

const ENV: Record<string, string> = {
  CLOUDFLARE_API_TOKEN: 'cf-token-test',
  CLOUDFLARE_ACCOUNT_ID: 'acc-123',
}

const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64), Buffer.from([0xff, 0xd9])])
const SOURCE_PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32)])

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

describe('cloudflare image adapter — multipart request shape', () => {
  it('sends multipart/form-data with prompt + image + dimensions', async () => {
    type FetchCall = [url: string, init: { body: FormData }]
    const calls: FetchCall[] = []
    const fetchMock = vi.fn(async (url: unknown, init: { body: FormData }) => {
      calls.push([String(url), init])
      return jsonResponse({ result: { image: Buffer.from(JPEG).toString('base64') } })
    })
    vi.stubGlobal('fetch', fetchMock)

    const result = await runImageGeneration(
      {
        prompt: 'Ürün kimliğini koru, arka planı değiştir.',
        sourceImage: { data: SOURCE_PNG, mimeType: 'image/png' },
        aspectRatio: '4:5',
      },
      { ...CF_MODEL, modelId: '@cf/black-forest-labs/flux-2-klein-4b' }
    )

    expect(result.provider).toBe('cloudflare')
    expect(result.modelKey).toBe('cf-flux-2-klein-4b')
    expect(result.data.subarray(0, 2)).toEqual(Buffer.from([0xff, 0xd8]))
    expect(calls).toHaveLength(1)
    expect(calls[0][0]).toContain('/accounts/acc-123/ai/run/@cf/black-forest-labs/flux-2-klein-4b')
    expect(calls[0][1].body.get('prompt')).toContain('Ürün kimliğini koru')
    expect((calls[0][1].body.get('image') as File).name).toBe('source.jpg')
    expect(calls[0][1].body.get('width')).toBe('1024')
  })

  it('t2i: source image olmadan da çalışır', async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ result: { image: Buffer.from(JPEG).toString('base64') } }))
    vi.stubGlobal('fetch', fetchMock)

    const result = await runImageGeneration(
      { prompt: 'lavanta sabunu reklam görseli', aspectRatio: '1:1' },
      CF_MODEL
    )
    expect(result.data[0]).toBe(0xff)
  })
})

describe('cloudflare image adapter — error handling', () => {
  it('429 → rate_limited retryable error', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('quota', { status: 429 })))
    await expect(
      runImageGeneration({ prompt: 'x', sourceImage: { data: SOURCE_PNG, mimeType: 'image/png' } }, CF_MODEL)
    ).rejects.toMatchObject({ code: 'rate_limited', retryable: true })
  })

  it('401 → non-retryable provider error', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('unauthorized', { status: 401 })))
    await expect(
      runImageGeneration({ prompt: 'x', sourceImage: { data: SOURCE_PNG, mimeType: 'image/png' } }, CF_MODEL)
    ).rejects.toMatchObject({ code: 'provider_error', retryable: false })
  })

  it('timeout → network error', async () => {
    vi.stubEnv('AI_IMAGE_TIMEOUT_MS', '50')
    const slowFetch = vi.fn(
      (_url: unknown, init?: { signal: AbortSignal }) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true })
        })
    )
    vi.stubGlobal('fetch', slowFetch)
    await expect(
      runImageGeneration({ prompt: 'x', sourceImage: { data: SOURCE_PNG, mimeType: 'image/png' } }, CF_MODEL)
    ).rejects.toMatchObject({ code: 'network' })
  })
})
