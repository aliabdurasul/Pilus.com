// OPT-IN integration test against the real NVIDIA NIM endpoint.
// Skipped automatically unless the AI_TEXT_* variables are present in the
// process environment (the API key is never written to the repository).

import { describe, expect, it } from 'vitest'
import { getAiTextConfig } from './config'
import { extractJsonContent, generateText } from './text-client'

const hasNvidiaConfig =
  !!process.env.AI_TEXT_API_KEY && process.env.AI_TEXT_PROVIDER === 'nvidia-nim'

describe.skipIf(!hasNvidiaConfig)('NVIDIA NIM integration (real API)', () => {
  // GLM-5.3-Flash is a hybrid reasoning model: without disabling thinking it
  // can exhaust a small token budget before writing visible content.
  const NIM_OPTIONS = {
    extra: { chat_template_kwargs: { enable_thinking: false } },
    maxTokens: 1024,
  }

  it('generates Turkish marketing text via the configured model', async () => {
    const config = getAiTextConfig()

    const result = await generateText(
      {
        messages: [
          { role: 'user', content: 'Bir kahve dükkanı için tek cümlelik kısa bir Instagram caption yaz. Yalnızca caption metnini döndür.' },
        ],
        temperature: 0.7,
        ...NIM_OPTIONS,
      },
      config
    )

    expect(result.content.trim().length).toBeGreaterThan(3)
    expect(result.model).toContain('glm-5.3-flash')
    expect(result.content).not.toContain('nvapi-')
  }, 60_000)

  it('returns valid JSON in JSON mode', async () => {
    const config = getAiTextConfig()

    const result = await generateText(
      {
        messages: [
          { role: 'user', content: 'Şu JSON nesnesini birebir döndür: {"ok":true,"dil":"tr"}. Başka hiçbir metin ekleme.' },
        ],
        jsonMode: true,
        ...NIM_OPTIONS,
      },
      config
    )

    const parsed = extractJsonContent<{ ok: boolean; dil: string }>(result)
    expect(parsed.ok).toBe(true)
    expect(parsed.dil).toBe('tr')
  }, 60_000)
})
