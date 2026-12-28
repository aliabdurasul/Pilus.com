// SERVER-ONLY: image adapter — bridges the model registry to image-capable
// providers. Provider-specific request/response shapes stay in this file.
//
// Implemented adapters:
//   gemini     → native generateContent (image in/out, product identity via
//                inline reference)
//   cloudflare → Workers AI multipart/form-data (FLUX 2 Klein 4B; t2i + i2i
//                gerçek API ile doğrulandı 27 Ara 2026)

import type { ModelRegistration } from './model-registry'
import { requireProviderCredentials } from './provider-credentials'

export interface ImageGenerationInput {
  /** Editing: instruction for what to change (background, composition...). */
  prompt: string
  /** Editing: the source product photo. */
  sourceImage?: { data: Buffer; mimeType: string }
  aspectRatio?: '1:1' | '4:5' | '9:16' | '16:9'
}

export interface NormalizedImageResult {
  data: Buffer
  mimeType: string
  /** Logical registry key (e.g. 'gemini-3.1-flash-image'). */
  modelKey: string
  provider: string
  modelId: string
}

const GEMINI_SIZES: Record<string, string> = {
  '1:1': '1K',
  '4:5': '1K',
  '9:16': '1K',
  '16:9': '1K',
}

const GEMINI_RATIOS: Record<string, string> = {
  '1:1': '1:1',
  '4:5': '4:5',
  '9:16': '9:16',
  '16:9': '16:9',
}

/**
 * Cloudflare Workers AI adapter (FLUX 2 Klein 4B — multipart/form-data):
 * JSON gövdesi 400 döndürüyor ("required properties are 'multipart'").
 * Girdi: prompt + opsiyonel image (i2i); çıktı: JSON { result: { image } }
 * veya binary görsel.
 */
async function cloudflareImage(
  model: ModelRegistration,
  input: ImageGenerationInput,
  apiToken: string,
  runBaseUrl: string
): Promise<NormalizedImageResult> {
  const width = 1024
  const height = input.aspectRatio === '4:5' ? 1280 : input.aspectRatio === '9:16' ? 1024 : input.aspectRatio === '16:9' ? 576 : 1024
  // Timeout: env ile yapılandırılabilir (AI_IMAGE_TIMEOUT_MS, varsayılan 120 s).
  const timeoutRaw = Number(process.env.AI_IMAGE_TIMEOUT_MS)
  const timeoutMs = Number.isFinite(timeoutRaw) && timeoutRaw > 0 ? Math.min(timeoutRaw, 300_000) : 120_000

  const form = new FormData()
  form.append('prompt', input.prompt)
  if (input.sourceImage) {
    form.append(
      'image',
      new Blob([new Uint8Array(input.sourceImage.data)], { type: input.sourceImage.mimeType }),
      'source.jpg'
    )
  }
  form.append('width', String(width))
  form.append('height', String(height))

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), timeoutMs)
  let response: Response
  try {
    response = await fetch(`${runBaseUrl}/@cf/black-forest-labs/flux-2-klein-4b`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiToken}`, Accept: 'application/json' },
      body: form,
      signal: controller.signal,
    })
  } catch (error) {
    throw new ImageProviderError('Görsel sağlayıcısına ulaşılamadı. Lütfen tekrar deneyin.', {
      code: 'network',
      cause: error,
    })
  } finally {
    clearTimeout(timeout)
  }

  const contentType = response.headers.get('content-type') ?? ''

  if (response.status === 429) {
    throw new ImageProviderError('Görsel üretim kotası doldu (429). Lütfen daha sonra tekrar deneyin.', {
      code: 'rate_limited',
      status: 429,
      retryable: true,
    })
  }
  if (response.status === 401 || response.status === 403) {
    throw new ImageProviderError('Görsel sağlayıcısına erişim reddedildi. Kimlik bilgilerini kontrol edin.', {
      code: 'provider_error',
      status: response.status,
    })
  }
  if (!response.ok) {
    const errorText = await response.text().catch(() => '')
    throw new ImageProviderError(
      `Görsel sağlayıcısı hatası (${response.status}). ${errorText.slice(0, 150)}`,
      { code: 'provider_error', status: response.status, retryable: response.status >= 500 }
    )
  }

  // Response: binary image veya JSON { result: { image: base64 } }
  if (contentType.includes('image')) {
    return {
      data: Buffer.from(await response.arrayBuffer()),
      mimeType: contentType.split(';')[0].trim(),
      modelKey: model.key,
      provider: model.provider,
      modelId: model.modelId,
    }
  }

  const text = await response.text().catch(() => '')
  let parsed: { result?: { image?: string }; image?: string } | null = null
  try {
    parsed = JSON.parse(text) as { result?: { image?: string }; image?: string }
  } catch {
    throw new ImageProviderError('Görsel sağlayıcısı geçersiz yanıt döndürdü.', {
      code: 'invalid_response',
      status: response.status,
    })
  }
  const b64 = parsed?.result?.image ?? parsed?.image
  if (!b64) {
    throw new ImageProviderError('Görsel sağlayıcısı boş bir görsel döndürdü. Lütfen tekrar deneyin.', {
      code: 'invalid_response',
      status: response.status,
    })
  }
  return {
    data: Buffer.from(b64, 'base64'),
    mimeType: 'image/jpeg',
    modelKey: model.key,
    provider: model.provider,
    modelId: model.modelId,
  }
}

export class ImageProviderError extends Error {
  readonly status?: number
  readonly code: string
  readonly retryable: boolean

  constructor(
    message: string,
    options: { status?: number; code?: string; retryable?: boolean; cause?: unknown } = {}
  ) {
    super(message)
    this.name = 'ImageProviderError'
    this.status = options.status
    this.code = options.code ?? 'provider_error'
    this.retryable = options.retryable ?? false
    if (options.cause !== undefined) this.cause = options.cause
  }
}

/**
 * Gemini native image adapter: generateContent with image input/output.
 * Editing keeps the product identity by passing the source photo as an
 * inline reference; the model is instructed to preserve it exactly.
 */
async function geminiImage(
  model: ModelRegistration,
  input: ImageGenerationInput,
  apiKey: string,
  baseUrl: string
): Promise<NormalizedImageResult> {
  const parts: Array<Record<string, unknown>> = [{ text: input.prompt }]
  if (input.sourceImage) {
    parts.push({
      inline_data: {
        mime_type: input.sourceImage.mimeType,
        data: input.sourceImage.data.toString('base64'),
      },
    })
  }

  const aspect = input.aspectRatio ?? '1:1'
  const body = {
    contents: [{ parts }],
    generationConfig: {
      responseModalities: ['IMAGE'],
      imageConfig: { aspectRatio: GEMINI_RATIOS[aspect] ?? '1:1', imageSize: GEMINI_SIZES[aspect] ?? '1K' },
    },
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 120_000)
  let response: Response
  try {
    response = await fetch(`${baseUrl}/models/${model.modelId}:generateContent`, {
      method: 'POST',
      headers: { 'x-goog-api-key': apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    })
  } catch (error) {
    throw new ImageProviderError('Görsel sağlayıcısına ulaşılamadı. Lütfen tekrar deneyin.', {
      code: 'network',
      cause: error,
    })
  } finally {
    clearTimeout(timeout)
  }

  if (response.status === 429) {
    throw new ImageProviderError(
      'Görsel üretim kotası doldu (429). Ücretsiz katmanda görsel üretimi bulunmuyor; ücretli erişim gerekiyor.',
      { code: 'rate_limited', status: 429, retryable: true }
    )
  }
  if (response.status === 403 || response.status === 401) {
    throw new ImageProviderError('Görsel sağlayıcısına erişim reddedildi. API anahtarını kontrol edin.', {
      code: 'provider_error',
      status: response.status,
    })
  }
  if (!response.ok) {
    const errorText = await response.text().catch(() => '')
    throw new ImageProviderError(
      `Görsel sağlayıcısı hatası (${response.status}). ${errorText.slice(0, 150)}`,
      { code: 'provider_error', status: response.status, retryable: response.status >= 500 }
    )
  }

  const json = (await response.json().catch(() => null)) as {
    candidates?: Array<{ content?: { parts?: Array<{ inlineData?: { data?: string; mimeType?: string } }> } }>
  } | null

  const outParts = json?.candidates?.[0]?.content?.parts ?? []
  for (const part of outParts) {
    const inline = part.inlineData ?? (part as { inline_data?: { data?: string; mimeType?: string } }).inline_data
    if (inline?.data) {
      return {
        data: Buffer.from(inline.data, 'base64'),
        mimeType: inline.mimeType ?? 'image/png',
        modelKey: model.key,
        provider: model.provider,
        modelId: model.modelId,
      }
    }
  }

  throw new ImageProviderError('Görsel sağlayıcısı boş bir görsel döndürdü. Lütfen tekrar deneyin.', {
    code: 'invalid_response',
    status: response.status,
  })
}

/**
 * Runs an image generation/editing request through the selected registry
 * model. Provider-specific shapes are handled here and normalized above.
 */
export async function runImageGeneration(
  input: ImageGenerationInput,
  model: ModelRegistration
): Promise<NormalizedImageResult> {
  const credentials = requireProviderCredentials(model.provider)
  if (model.provider === 'gemini') {
    return geminiImage(model, input, credentials.apiKey, credentials.baseUrl)
  }
  if (model.provider === 'cloudflare') {
    return cloudflareImage(model, input, credentials.apiKey, credentials.baseUrl)
  }
  throw new ImageProviderError(
    `"${model.provider}" için görsel adapter'ı henüz uygulanmadı.`,
    { code: 'provider_error' }
  )
}
