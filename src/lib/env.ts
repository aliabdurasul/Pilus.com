type Env = {
  NEXT_PUBLIC_SUPABASE_URL: string
  NEXT_PUBLIC_SUPABASE_ANON_KEY: string
  SUPABASE_SERVICE_ROLE_KEY: string
  NVIDIA_API_KEY: string
  NVIDIA_MODEL: string
  NVIDIA_BASE_URL: string
  META_APP_ID: string
  META_APP_SECRET: string
  META_REDIRECT_URI: string
  TOKEN_ENCRYPTION_KEY: string
  QUEUE_URL: string
  CRON_SECRET: string
  WORKER_SECRET: string
  APP_URL: string
}

let resolvedEnv: Env | null = null

function getEnv(): Env {
  if (resolvedEnv) {
    return resolvedEnv
  }

  const required: (keyof Env)[] = [
    'NEXT_PUBLIC_SUPABASE_URL',
    'NEXT_PUBLIC_SUPABASE_ANON_KEY',
    'SUPABASE_SERVICE_ROLE_KEY',
    'NVIDIA_API_KEY',
    'NVIDIA_MODEL',
    'NVIDIA_BASE_URL',
    'META_APP_ID',
    'META_APP_SECRET',
    'META_REDIRECT_URI',
    'TOKEN_ENCRYPTION_KEY',
    'QUEUE_URL',
    'CRON_SECRET',
    'WORKER_SECRET',
    'APP_URL',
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
    SUPABASE_SERVICE_ROLE_KEY: raw.SUPABASE_SERVICE_ROLE_KEY!,
    NVIDIA_API_KEY: raw.NVIDIA_API_KEY!,
    NVIDIA_MODEL: raw.NVIDIA_MODEL!,
    NVIDIA_BASE_URL: raw.NVIDIA_BASE_URL!,
    META_APP_ID: raw.META_APP_ID!,
    META_APP_SECRET: raw.META_APP_SECRET!,
    META_REDIRECT_URI: raw.META_REDIRECT_URI!,
    TOKEN_ENCRYPTION_KEY: raw.TOKEN_ENCRYPTION_KEY!,
    QUEUE_URL: raw.QUEUE_URL!,
    CRON_SECRET: raw.CRON_SECRET!,
    WORKER_SECRET: raw.WORKER_SECRET!,
    APP_URL: raw.APP_URL!,
  }

  return resolvedEnv
}

export const env = getEnv()
