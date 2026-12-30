'use client'

import * as React from 'react'
import { Suspense, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { supabase } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { useLocale } from '@/lib/i18n-context'
import { authErrorUserMessage } from '@/lib/auth-errors'

function ResetPasswordForm() {
  const { translate } = useLocale()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const accessToken = searchParams.get('access_token')
  const refreshToken = searchParams.get('refresh_token')

  // Session gate: the PKCE flow exchanges the email-link code in
  // /auth/callback before landing here, so a valid recovery session already
  // exists in cookies. Legacy token params are still honored. No session →
  // the link is expired/reused — say so instead of a cryptic update failure.
  const [sessionState, setSessionState] = React.useState<'checking' | 'ok' | 'missing'>(
    accessToken && refreshToken ? 'ok' : 'checking'
  )

  React.useEffect(() => {
    if (accessToken && refreshToken) return
    let mounted = true
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (mounted) setSessionState(user ? 'ok' : 'missing')
    })
    return () => {
      mounted = false
    }
  }, [accessToken, refreshToken])

  if (sessionState === 'checking') {
    return (
      <div className="flex min-h-screen flex-col bg-bg-primary text-text-primary">
        <div className="flex flex-1 items-center justify-center px-4">
          <p className="text-sm text-text-secondary" role="status">Bağlantı doğrulanıyor…</p>
        </div>
      </div>
    )
  }

  if (sessionState === 'missing') {
    return (
      <div className="flex min-h-screen flex-col bg-bg-primary text-text-primary">
        <div className="flex flex-1 items-center justify-center px-4 sm:px-6 lg:px-8">
          <Card padding="none" className="w-full max-w-md elevated">
            <div className="p-6 text-center">
              <h2 className="text-2xl font-bold text-text-primary mb-2">Bağlantı geçersiz</h2>
              <p className="text-sm text-text-secondary mb-6">
                Bu şifre sıfırlama bağlantısı süresi dolmuş veya daha önce kullanılmış olabilir.
                Lütfen yeni bir sıfırlama bağlantısı isteyin.
              </p>
              <Button variant="primary" className="w-full" onClick={() => router.push('/forgot-password')}>
                Yeni Bağlantı İste
              </Button>
              <Button variant="ghost" className="mt-2 w-full" onClick={() => router.push('/login')}>
                Giriş Sayfasına Dön
              </Button>
            </div>
          </Card>
        </div>
      </div>
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    if (password !== confirmPassword) {
      setError(translate('auth.passwordMismatch'))
      setLoading(false)
      return
    }

    try {
      if (accessToken && refreshToken) {
        const { error: sessionError } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        })

        if (sessionError) {
          setError(authErrorUserMessage(sessionError.message))
          setLoading(false)
          return
        }
      }

      const { error: updateError } = await supabase.auth.updateUser({
        password,
      })

      if (updateError) {
        setError(authErrorUserMessage(updateError.message))
        setLoading(false)
        return
      }

      router.push('/login')
      router.refresh()
    } catch (err) {
      setError('Bir hata oluştu. Tekrar deneyin.')
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-bg-primary text-text-primary">
      <div className="flex-1 flex items-center justify-center px-4 sm:px-6 lg:px-8">
        <Card padding="none" className="w-full max-w-md elevated">
          <div className="p-6">
            <div className="text-center mb-8">
              <span className="text-brand-primary font-bold text-lg tracking-tight">
                Pilus
              </span>
              <span className="text-text-secondary text-sm font-normal ml-1">
                .ai
              </span>
            </div>
            <h2 className="text-2xl font-bold text-text-primary mb-2">
              Yeni Şifre Oluşturun
            </h2>
            <p className="text-sm text-text-secondary mb-6">
              Yeni şifrenizi girin ve hesabınıza erişimi geri alın.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label={translate('auth.newPassword')}
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <Input
                label={translate('auth.confirmPassword')}
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
              {error && (
                <p className="text-sm text-color-error-strong mb-4" role="alert">
                  {error}
                </p>
              )}
              <Button type="submit" variant="primary" className="w-full" loading={loading}>
                Şifreyi Sıfırla
              </Button>
            </form>

            <div className="mt-6 pt-6 border-t border-border-default">
              <p className="text-sm text-text-secondary text-center">
                Giriş yapmak ister misiniz?{' '}
                <a href="/login" className="text-brand-primary hover:text-brand-primary-hover font-medium">
                  Giriş yapın
                </a>
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
  }

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen flex-col bg-bg-primary text-text-primary">
        <div className="flex-1 flex items-center justify-center px-4 sm:px-6 lg:px-8">
          <Card padding="none" className="w-full max-w-md elevated">
            <div className="p-6 text-center">
              <p className="text-sm text-text-secondary">Yükleniyor...</p>
            </div>
          </Card>
        </div>
      </div>
    }>
      <ResetPasswordForm />
    </Suspense>
  )
  }