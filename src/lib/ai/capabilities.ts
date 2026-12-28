// Provider-independent AI capability definitions and adapter support map.
// A capability is only "available" when at least one enabled model declares it
// AND an implemented adapter exists for that model's provider.

export const AI_CAPABILITIES = [
  'text_generation',
  'structured_text',
  'image_analysis',
  'image_generation',
  'image_editing',
  'background_removal',
  'background_replacement',
  'image_enhancement',
  'video_generation',
] as const

export type AiCapability = (typeof AI_CAPABILITIES)[number]

/**
 * Adapters implemented in this codebase. Text/multimodal adapters use the
 * OpenAI-compatible client (text-client.ts); the Gemini IMAGE adapter is
 * implemented in image-adapter.ts (native generateContent with image output).
 * Image/video adapters for other providers are future work — declaring a
 * model with those capabilities in the registry is not enough to make them
 * callable.
 */
export const IMPLEMENTED_ADAPTERS: Record<string, AiCapability[]> = {
  'nvidia-nim': ['text_generation', 'structured_text', 'image_analysis'],
  gemini: [
    'text_generation',
    'structured_text',
    'image_analysis',
    'image_generation',
    'image_editing',
    'background_replacement',
    'image_enhancement',
  ],
  openai: ['text_generation', 'structured_text', 'image_analysis'],
  // Cloudflare Workers AI multipart adapter (image-adapter.ts, FLUX 2 Klein):
  // t2i + i2i gerçek API ile doğrulandı (27 Ara 2026). Arka plan kaldırma
  // (şeffaf çıktı) desteklenmiyor — model JPEG üretir.
  cloudflare: ['image_generation', 'image_editing', 'background_replacement'],
  custom: ['text_generation', 'structured_text', 'image_analysis'],
}

export function adapterSupports(provider: string, capability: AiCapability): boolean {
  return (IMPLEMENTED_ADAPTERS[provider] ?? []).includes(capability)
}
