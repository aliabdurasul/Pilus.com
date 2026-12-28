// Central model registry + capability-based routing.
// Models are declarative entries: swapping providers or models never touches
// business logic. Routing picks the best ENABLED model whose provider has an
// implemented adapter for the requested capability.

import type { AiProviderId } from './config'
import { adapterSupports, type AiCapability } from './capabilities'

export interface ModelRegistration {
  /** Logical key used in job metadata and routing decisions. */
  key: string
  provider: AiProviderId
  /** Provider-side model name sent in API requests. */
  modelId: string
  capabilities: AiCapability[]
  /** 1 (basic) .. 5 (best known quality for the task). */
  quality: number
  speed: 'fast' | 'medium' | 'slow'
  freeTier: boolean
  enabled: boolean
  /** Human-facing notes (e.g. known limitations). */
  notes?: string
}

// Pricing/quality snapshot: Aralık 2026 (aistudio.google.com, build.nvidia.com,
// developers.openai.com). Paid models stay disabled until credentials exist —
// automatic failover to paid providers is intentionally NOT implemented.
export const MODEL_REGISTRY: ModelRegistration[] = [
  {
    key: 'gemini-3.5-flash-lite',
    provider: 'gemini',
    modelId: 'gemini-3.5-flash-lite',
    capabilities: ['text_generation', 'structured_text', 'image_analysis'],
    quality: 3,
    speed: 'fast',
    freeTier: true,
    enabled: true,
    notes: 'Production text provider (Aralık 2026). Free tier: 0.7-5 s ölçüldü.',
  },
  {
    key: 'gemini-3.5-flash',
    provider: 'gemini',
    modelId: 'gemini-3.5-flash',
    capabilities: ['text_generation', 'structured_text', 'image_analysis'],
    quality: 4,
    speed: 'slow',
    freeTier: true,
    enabled: true,
    notes: 'Ücretsiz katmanda ölçülen gecikme ~145 s (27 Ara 2026) — routing flash-lite\'ı tercih eder.',
  },
  {
    key: 'nvidia-glm-5.3-flash',
    provider: 'nvidia-nim',
    modelId: 'z-ai/glm-5.3-flash',
    capabilities: ['text_generation', 'structured_text', 'image_analysis'],
    quality: 3,
    speed: 'medium',
    freeTier: true,
    enabled: true,
    notes: 'Yedek/geliştirme sağlayıcısı. Thinking modu için AI_TEXT_EXTRA_BODY ile kapatılır; NIM ücretsiz endpoint sunucular (Vercel datacenter IP) üzerinden yüksek gecikme gösterebilir.',
  },
  {
    key: 'gpt-4.1-mini',
    provider: 'openai',
    modelId: 'gpt-4.1-mini',
    capabilities: ['text_generation', 'structured_text', 'image_analysis'],
    quality: 4,
    speed: 'fast',
    freeTier: false,
    enabled: false, // no OPENAI_API_KEY configured
    notes: 'Ücretli; 14 Oca 2027 emeklilik duyurusu mevcut — alternatif değerlendirilmeli.',
  },
  // Image capabilities: Cloudflare FLUX 2 Klein 4B — production image provider
  // (gerçek t2i + i2i testleriyle doğrulandı 27 Ara 2026; 2.7-14 s, $0.00115/görsel).
  {
    key: 'cf-flux-2-klein-4b',
    provider: 'cloudflare',
    modelId: '@cf/black-forest-labs/flux-2-klein-4b',
    capabilities: ['image_generation', 'image_editing', 'background_replacement'],
    quality: 3,
    speed: 'fast',
    freeTier: true,
    enabled: true,
    notes: 'Workers AI multipart. Ürün kimliği koruma için ek test gerekebilir — görsel inceleme önerilir.',
  },
  // Gemini image models: adapter hazır (image-adapter.ts) fakat ücretsiz key
  // 429 döndürüyor (27 Ara 2026 ölçümü) — billing açıldığında enabled:true.
  {
    key: 'gemini-3.1-flash-image',
    provider: 'gemini',
    modelId: 'gemini-3.1-flash-image',
    capabilities: ['image_generation', 'image_editing', 'background_replacement', 'background_removal', 'image_enhancement'],
    quality: 4,
    speed: 'medium',
    freeTier: false,
    enabled: false, // ücretli Gemini erişimi gerekiyor (429 ölçüldü)
    notes: 'Native adapter hazır. Ücretsiz key: 429 tüm image modellerinde. Maliyet ~$0.067/görsel (1K, Ara 2026).',
  },
  {
    key: 'nvidia-flux-1-schnell',
    provider: 'nvidia-nim',
    modelId: 'black-forest-labs/flux.1-schnell',
    capabilities: ['image_generation'],
    quality: 3,
    speed: 'fast',
    freeTier: false,
    enabled: false, // NIM hosted image endpoint'leri 6 Ara 2026'da EOL (410 ölçüldü)
    notes: 'Eski NIM image endpoint EOL — ücretsiz katmanda artık çağrılamıyor.',
  },
]

export class NoModelAvailableError extends Error {
  readonly capability: AiCapability
  constructor(capability: AiCapability) {
    super(`"${capability}" yeteneği için kullanılabilir bir model yok. Lütfen daha sonra tekrar deneyin.`)
    this.name = 'NoModelAvailableError'
    this.capability = capability
  }
}

/**
 * Picks the best enabled model for a capability: adapter implemented for the
 * provider, capability declared, enabled. Routing policy: measured speed
 * first (a slow model that times out delivers zero quality — especially on
 * free/shared endpoints), then quality. Registry data is the tuning knob.
 */
export function selectModel(capability: AiCapability): ModelRegistration | null {
  const candidates = MODEL_REGISTRY.filter(
    (m) =>
      m.enabled &&
      m.capabilities.includes(capability) &&
      adapterSupports(m.provider, capability)
  )
  if (candidates.length === 0) return null
  const speedRank = { fast: 0, medium: 1, slow: 2 } as const
  return candidates.sort((a, b) => speedRank[a.speed] - speedRank[b.speed] || b.quality - a.quality)[0]
}

/** Ordered fallback list for a capability, EXCLUDING the given model key. */
export function selectFallbackModels(
  capability: AiCapability,
  excludeKey?: string
): ModelRegistration[] {
  return MODEL_REGISTRY.filter(
    (m) =>
      m.enabled &&
      m.key !== excludeKey &&
      m.capabilities.includes(capability) &&
      adapterSupports(m.provider, capability)
  ).sort((a, b) => b.quality - a.quality)
}
