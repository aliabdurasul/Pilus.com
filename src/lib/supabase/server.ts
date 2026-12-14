import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { config } from '@/lib/config'

export function createClient() {
  const cookieStore = cookies()

  return createServerClient(config.supabase.url, config.supabase.anonKey, {
    cookies: {
      get(name: string) {
        return cookieStore.get(name)?.value
      },
    },
  })
}
