// Pure auth error mapping for the Supabase GoTrue messages surfaced in the UI.
// Deliberately dependency-free (no Supabase / Next imports) so it stays unit-testable
// without a server runtime — same approach as workspace-validation.ts / catalog-validation.ts.
//
// Design rules:
// - Never show raw GoTrue messages to users; map to clear Turkish copy.
// - NEVER auto-retry email sends: retrying a rate-limited request only extends the block.
// - Unknown errors fall back to a generic message; the raw text is never leaked to the UI.

export type AuthErrorKind =
  | 'rate_limit'
  | 'not_confirmed'
  | 'invalid_credentials'
  | 'already_registered'
  | 'weak_password'
  | 'password_same'
  | 'session_invalid'
  | 'unknown'

export type MappedAuthError = {
  kind: AuthErrorKind
  /** User-facing Turkish message, safe to render directly in the UI. */
  userMessage: string
}

const MESSAGES: Record<AuthErrorKind, string> = {
  rate_limit:
    'Kısa süre içinde çok fazla e-posta isteği yapıldı. Lütfen birkaç dakika bekleyip tekrar deneyin; bu sürede tekrar denemek limiti uzatır.',
  not_confirmed:
    'E-posta adresinizi doğrulamamışsınız. Gelen kutunuzdaki doğrulama bağlantısına tıklayın ve ardından giriş yapın.',
  invalid_credentials: 'E-posta veya şifre hatalı.',
  already_registered:
    'Bu e-posta adresi ile kayıtlı bir hesap var. Giriş yapmayı deneyin veya şifrenizi sıfırlayın.',
  weak_password: 'Şifre en az 6 karakter olmalıdır.',
  password_same: 'Yeni şifre eski şifrenizden farklı olmalıdır.',
  session_invalid:
    'Oturum bağlantısı geçersiz veya süresi dolmuş. Şifre sıfırlama bağlantısını tekrar isteyin.',
  unknown: 'İşlem tamamlanamadı. Lütfen tekrar deneyin.',
}

// Ordered matchers against known Supabase GoTrue messages (case-insensitive).
const MATCHERS: Array<{ kind: AuthErrorKind; patterns: string[] }> = [
  {
    // GoTrue: "Email rate limit exceeded" (signup/magic-link email sends)
    kind: 'rate_limit',
    patterns: ['email rate limit exceeded'],
  },
  {
    // GoTrue: "For security purposes, you can only request this once every 60 seconds"
    kind: 'rate_limit',
    patterns: ['only request this once every', 'request this again after'],
  },
  {
    // GoTrue: "Email not confirmed"
    kind: 'not_confirmed',
    patterns: ['email not confirmed', 'not confirmed'],
  },
  {
    // GoTrue: "Invalid login credentials"
    kind: 'invalid_credentials',
    patterns: ['invalid login credentials', 'invalid credentials'],
  },
  {
    // GoTrue: "User already registered" / "A user with this email address has already been registered"
    kind: 'already_registered',
    patterns: ['already registered', 'already been registered'],
  },
  {
    // GoTrue: "Password should be at least 6 characters"
    kind: 'weak_password',
    patterns: ['password should be at least', 'password should have been at least'],
  },
  {
    // GoTrue: "New password should be different from the old password."
    kind: 'password_same',
    patterns: ['different from the old password'],
  },
  {
    // Session/token problems (expired or reused reset links)
    kind: 'session_invalid',
    patterns: ['invalid session', 'session not found', 'refresh_token', 'invalid claim'],
  },
]

export function mapAuthError(message: string | null | undefined): MappedAuthError {
  const normalized = (message ?? '').toLowerCase()

  if (normalized.length === 0) {
    return { kind: 'unknown', userMessage: MESSAGES.unknown }
  }

  for (const matcher of MATCHERS) {
    if (matcher.patterns.some((p) => normalized.includes(p))) {
      return { kind: matcher.kind, userMessage: MESSAGES[matcher.kind] }
    }
  }

  // Generic rate-limit family catch-all (kept after specific matchers).
  if (normalized.includes('rate limit') || normalized.includes('too many requests')) {
    return { kind: 'rate_limit', userMessage: MESSAGES.rate_limit }
  }

  return { kind: 'unknown', userMessage: MESSAGES.unknown }
}

/** Convenience wrapper for the common `if (authError) setError(...)` flow. */
export function authErrorUserMessage(message: string | null | undefined): string {
  return mapAuthError(message).userMessage
}
