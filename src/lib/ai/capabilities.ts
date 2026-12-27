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
  'video_generation',
] as const

export type AiCapability = (typeof AI_CAPABILITIES)[number]

/**
 * Adapters implemented in this codebase. All current adapters are
 * OpenAI-compatible text/multimodal chat adapters (see text-client.ts).
 * Image/video adapters are future work — declaring a model with those
 * capabilities in the registry is not enough to make them callable.
 */
export const IMPLEMENTED_ADAPTERS: Record<string, AiCapability[]> = {
  'nvidia-nim': ['text_generation', 'structured_text', 'image_analysis'],
  gemini: ['text_generation', 'structured_text', 'image_analysis'],
  openai: ['text_generation', 'structured_text', 'image_analysis'],
  custom: ['text_generation', 'structured_text', 'image_analysis'],
}

export function adapterSupports(provider: string, capability: AiCapability): boolean {
  return (IMPLEMENTED_ADAPTERS[provider] ?? []).includes(capability)
}
