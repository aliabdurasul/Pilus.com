import { env } from './env'

export const config = {
  supabase: {
    url: env.NEXT_PUBLIC_SUPABASE_URL,
    anonKey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    serviceRoleKey: env.SUPABASE_SERVICE_ROLE_KEY,
  },
  nvidia: {
    apiKey: env.NVIDIA_API_KEY,
    model: env.NVIDIA_MODEL,
    baseUrl: env.NVIDIA_BASE_URL,
  },
  meta: {
    appId: env.META_APP_ID,
    appSecret: env.META_APP_SECRET,
    redirectUri: env.META_REDIRECT_URI,
  },
  security: {
    tokenEncryptionKey: env.TOKEN_ENCRYPTION_KEY,
  },
  queue: {
    url: env.QUEUE_URL,
  },
  cron: {
    secret: env.CRON_SECRET,
  },
  worker: {
    secret: env.WORKER_SECRET,
  },
  app: {
    url: env.APP_URL,
  },
} as const

export type Config = typeof config
