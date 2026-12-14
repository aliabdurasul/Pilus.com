type Env = {
  NEXT_PUBLIC_SUPABASE_URL: string
  NEXT_PUBLIC_SUPABASE_ANON_KEY: string
}

let resolvedEnv: Env | null = null

function getEnv(): Env {
  if (resolvedEnv) {
    return resolvedEnv
  }

  const required: (keyof Env)[] = [
    'NEXT_PUBLIC_SUPABASE_URL',
    'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  ]

  const missing = required.filter((key) => !process.env[key])

  if (missing.length > 0) {
    throw new Error(
      `Eksik environment değişkenleri: ${missing.join(', ')}`
    )
  }

  const raw = process.env as unknown as Record<string, string | undefined>
  resolvedEnv = {
    NEXT_PUBLIC_SUPABASE_URL: raw.NEXT_PUBLIC_SUPABASE_URL!,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: raw.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  }

  return resolvedEnv
}

export const env = getEnv()
