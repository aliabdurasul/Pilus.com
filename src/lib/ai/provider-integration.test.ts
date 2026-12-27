// OPT-IN integration test against the REAL configured AI text provider
// (NVIDIA NIM, Gemini, OpenAI or custom — whatever AI_TEXT_* points to).
// Skipped automatically unless AI_TEXT_API_KEY is present in the process
// environment; the key is never written to the repository.

import { describe, expect, it } from 'vitest'
import { getAiTextConfig } from './config'
import { extractJsonContent, generateText } from './text-client'

const hasConfig = !!process.env.AI_TEXT_API_KEY

describe.skipIf(!hasConfig)('AI text provider integration (real API)', () => {
  it('generates a Turkish Instagram caption', async () => {
    const config = getAiTextConfig()

    const result = await generateText(
      {
        messages: [
          { role: 'user', content: 'Bir kahve dükkanı için tek cümlelik kısa bir Instagram caption yaz. Yalnızca caption metnini döndür.' },
        ],
        temperature: 0.7,
        maxTokens: 512,
      },
      config
    )

    expect(result.content.trim().length).toBeGreaterThan(3)
    expect(result.model.length).toBeGreaterThan(0)
    expect(result.content).not.toContain('AIza')
  }, 120_000)

  it('generates hashtags as valid JSON', async () => {
    const config = getAiTextConfig()

    const result = await generateText(
      {
        messages: [
          { role: 'user', content: 'Ev yapımı sabun markası için 5 hashtag üret. Şu JSON formatında döndür: {"hashtags":["..."]}. Başka metin ekleme.' },
        ],
        jsonMode: true,
        maxTokens: 512,
      },
      config
    )

    const parsed = extractJsonContent<{ hashtags: string[] }>(result)
    expect(Array.isArray(parsed.hashtags)).toBe(true)
    expect(parsed.hashtags.length).toBeGreaterThan(0)
  }, 120_000)

  it('generates ad copy (title + price + description) as valid JSON', async () => {
    const config = getAiTextConfig()

    const result = await generateText(
      {
        messages: [
          { role: 'user', content: 'El yapımı sabun için kampanya başlığı, fiyat vurgusu ve kısa açıklama üret. JSON döndür: {"title":"...","price_text":"...","description":"..."}' },
        ],
        jsonMode: true,
        maxTokens: 512,
      },
      config
    )

    const parsed = extractJsonContent<{ title: string; price_text: string; description: string }>(result)
    expect(parsed.title.length).toBeGreaterThan(2)
    expect(parsed.price_text.length).toBeGreaterThan(2)
    expect(parsed.description.length).toBeGreaterThan(2)
  }, 120_000)
})
