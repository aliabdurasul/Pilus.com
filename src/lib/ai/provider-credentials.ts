// SERVER-ONLY: per-provider credential resolution.
//
// Providers are configured independently so switching models never couples to
// one set of variables. Resolution order per provider:
//   1. Provider-prefixed variables (e.g. GEMINI_API_KEY)
//   2. The 2.6.1 legacy pair (AI_TEXT_API_KEY / AI_TEXT_BASE_URL) — only when
//      AI_TEXT_PROVIDER matches the requested provider (back-compat).

import { AiConfigError } from './config'
import type { AiProviderId } from './config'

export interface ProviderCredentials {
  apiKey: string
  baseUrl: string
}

const DEFAULT_BASE_URLS: Record<AiProviderId, string> = {
  'nvidia-nim': 'https://integrate.api.nvidia.com/v1',
  gemini: 'https://generativelanguage.googleapis.com/v1beta/openai',
  openai: 'https://api.openai.com/v1',
  // Cloudflare Workers AI run URL — hesap ID env'den gelir (aşağıda çözülür).
  cloudflare: '',
  custom: '',
}

const PROVIDER_KEY_NAMES: Record<AiProviderId, string> = {
  'nvidia-nim': 'NVIDIA_API_KEY',
  gemini: 'GEMINI_API_KEY',
  openai: 'OPENAI_API_KEY',
  cloudflare: 'CLOUDFLARE_API_TOKEN',
  custom: 'CUSTOM_AI_API_KEY',
}

function cloudflareBaseUrl(env: Record<string, string | undefined>): string | null {
  const accountId = env['CLOUDFLARE_ACCOUNT_ID']?.trim()
  if (!accountId) return null
  return `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run`
}

/**
 * Resolves credentials for a provider from the server environment.
 * Returns null when the provider has no usable credentials configured —
 * callers surface this as an explicit "not configured" state (never a guess).
 */
export function getProviderCredentials(
  provider: AiProviderId,
  env: Record<string, string | undefined> = process.env
): ProviderCredentials | null {
  const providerKeyName = PROVIDER_KEY_NAMES[provider]

  if (provider === 'cloudflare') {
    const token = env['CLOUDFLARE_API_TOKEN']?.trim()
    const baseUrl = cloudflareBaseUrl(env)
    if (!token || !baseUrl) return null
    return { apiKey: token, baseUrl }
  }

  const apiKey = env[providerKeyName]?.trim()
  const baseUrl = (env[`${provider.replace(/-/g, '_').toUpperCase()}_BASE_URL`] ?? DEFAULT_BASE_URLS[provider])?.trim()

  if (apiKey) {
    return { apiKey, baseUrl: (baseUrl || DEFAULT_BASE_URLS[provider]).replace(/\/+$/, '') }
  }

  // Back-compat: the Phase 2.6.1 variables when they point at this provider.
  const legacyProvider = env['AI_TEXT_PROVIDER']?.trim().toLowerCase()
  const legacyKey = env['AI_TEXT_API_KEY']?.trim()
  const legacyBaseUrl = env['AI_TEXT_BASE_URL']?.trim()
  if (legacyKey && legacyProvider === provider) {
    return {
      apiKey: legacyKey,
      baseUrl: (legacyBaseUrl || DEFAULT_BASE_URLS[provider]).replace(/\/+$/, ''),
    }
  }

  return null
}

/** Like getProviderCredentials but throws a clear error when unconfigured. */
export function requireProviderCredentials(
  provider: AiProviderId,
  env: Record<string, string | undefined> = process.env
): ProviderCredentials {
  const credentials = getProviderCredentials(provider, env)
  if (!credentials) {
    throw new AiConfigError(
      `AI sağlayıcısı "${provider}" için kimlik bilgisi bulunamadı (${PROVIDER_KEY_NAMES[provider]} tanımlı değil).`
    )
  }
  return credentials
}
