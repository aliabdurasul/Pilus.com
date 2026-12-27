// SERVER-ONLY: text adapter — bridges the model registry to the
// OpenAI-compatible text client. All provider-specific wiring (credentials,
// base URL, provider quirks) stays inside this file.

import { AiConfigError, type AiTextConfig } from './config'
import { requireProviderCredentials } from './provider-credentials'
import { NoModelAvailableError, type ModelRegistration } from './model-registry'
import { generateText, type AiTextResult } from './text-client'

const DEFAULT_TIMEOUT_MS = 30_000
const MAX_TIMEOUT_MS = 120_000

/**
 * Builds a text client config for a specific registry model, resolving that
 * provider's own credentials from the server environment.
 */
export function buildTextConfigForModel(
  model: ModelRegistration,
  env: Record<string, string | undefined> = process.env
): AiTextConfig {
  const credentials = requireProviderCredentials(model.provider, env)

  const timeoutRaw = env['AI_TEXT_TIMEOUT_MS']?.trim()
  let timeoutMs = DEFAULT_TIMEOUT_MS
  if (timeoutRaw) {
    const value = Number(timeoutRaw)
    if (Number.isFinite(value) && value > 0) timeoutMs = Math.min(Math.trunc(value), MAX_TIMEOUT_MS)
  }

  // Optional provider-specific body fields (e.g. NVIDIA thinking toggle).
  let extraBody: Record<string, unknown> | undefined
  const rawExtra = env['AI_TEXT_EXTRA_BODY']?.trim()
  if (rawExtra) {
    try {
      const parsed = JSON.parse(rawExtra) as unknown
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        extraBody = parsed as Record<string, unknown>
      }
    } catch {
      // Ignore malformed extra body for adapter-driven calls; the direct
      // Phase 2.6.1 config path still surfaces it as a hard error.
    }
  }

  return {
    provider: model.provider,
    baseUrl: credentials.baseUrl,
    apiKey: credentials.apiKey,
    model: model.modelId,
    timeoutMs,
    maxRetries: 1,
    extraBody,
  }
}

export interface NormalizedTextResult {
  content: string
  /** Logical registry key (e.g. 'gemini-3.5-flash-lite'). */
  modelKey: string
  provider: string
  modelId: string
  usage?: AiTextResult['usage']
  finishReason?: string
}

/** Runs a chat completion through the selected registry model. */
export async function runTextGeneration(
  input: {
    messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>
    jsonMode?: boolean
    temperature?: number
    maxTokens?: number
  },
  model: ModelRegistration
): Promise<NormalizedTextResult> {
  const config = buildTextConfigForModel(model)
  const result = await generateText(
    {
      messages: input.messages,
      jsonMode: input.jsonMode,
      temperature: input.temperature,
      maxTokens: input.maxTokens,
      extra: config.extraBody,
    },
    config
  )
  return {
    content: result.content,
    modelKey: model.key,
    provider: model.provider,
    modelId: model.modelId,
    usage: result.usage,
    finishReason: result.finishReason,
  }
}

/** Routes a capability to a model and runs the request — or fails clearly. */
export async function runCapabilityText(
  capability: Parameters<typeof import('./model-registry').selectModel>[0],
  input: Parameters<typeof runTextGeneration>[0]
): Promise<{ result: NormalizedTextResult; model: ModelRegistration }> {
  const { selectModel } = await import('./model-registry')
  const model = selectModel(capability)
  if (!model) throw new NoModelAvailableError(capability)
  const result = await runTextGeneration(input, model)
  return { result, model }
}

// Re-exported for route handlers that need config-level diagnostics.
export { AiConfigError }
