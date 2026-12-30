import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse, type NextRequest } from 'next/server'

/**
 * Only local paths survive: absolute URLs, protocol-relative '//evil.com',
 * backslash tricks and control characters all fall back to the default.
 */
function safeLocalNext(next: string | null): string {
  if (!next) return '/dashboard'
  if (!next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return '/dashboard'
  if (/[\s\u0000-\u001F]/.test(next)) return '/dashboard'
  return next
}

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')
  const next = safeLocalNext(requestUrl.searchParams.get('next'))

  if (code) {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookies().get(name)?.value
          },
          set(name: string, value: string, options: CookieOptions) {
            cookies().set(name, value, options)
          },
          remove(name: string, options: CookieOptions) {
            cookies().set(name, '', { ...options, maxAge: 0 })
          },
        },
      }
    )

    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      return NextResponse.redirect(new URL(next, requestUrl.origin))
    }
    // Expired / reused / invalid code: land on the intended page with an
    // explicit auth_error flag — the page shows a clear Turkish message
    // instead of a silent drop or a false success state.
    return NextResponse.redirect(new URL(`${next}${next.includes('?') ? '&' : '?'}auth_error=1`, requestUrl.origin))
  }

  return NextResponse.redirect(new URL('/login', requestUrl.origin))
}
