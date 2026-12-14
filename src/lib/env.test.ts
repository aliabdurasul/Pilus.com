import { describe, it, expect } from 'vitest'

// Mock environment variable validation logic
function getEnv(required: string[], env: Record<string, string | undefined>) {
  const missing = required.filter((key) => !env[key])
  if (missing.length > 0) {
    throw new Error(`Eksik environment değişkenleri: ${missing.join(', ')}`)
  }
  return env
}

describe('environment validation', () => {
  it('passes when all required vars are present', () => {
    const required = ['NEXT_PUBLIC_SUPABASE_URL', 'NVIDIA_API_KEY']
    const env = {
      NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
      NVIDIA_API_KEY: 'test-key',
    }
    expect(() => getEnv(required, env)).not.toThrow()
  })

  it('throws when required vars are missing', () => {
    const required = ['NEXT_PUBLIC_SUPABASE_URL', 'NVIDIA_API_KEY']
    const env = {
      NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
    }
    expect(() => getEnv(required, env)).toThrow(
      'Eksik environment değişkenleri: NVIDIA_API_KEY'
    )
  })

  it('throws when all required vars are missing', () => {
    const required = ['A', 'B', 'C']
    const env = {}
    expect(() => getEnv(required, env)).toThrow(
      'Eksik environment değişkenleri: A, B, C'
    )
  })
})
