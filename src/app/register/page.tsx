'use client'

import * as React from 'react'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { useLocale } from '@/lib/i18n-context'
import { authErrorUserMessage } from '@/lib/auth-errors'

export default function RegisterPage() {
  const { translate } = useLocale()
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [sentConfirmation, setSentConfirmation] = useState(false)
  const [resendState, setResendState] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [resendError, setResendError] = useState('')

  const handleResend = async () => {
    if (resendState === 'sending') return
    setResendError('')
    setResendState('sending')
    try {
      const { error: resendError } = await supabase.auth.resend({
        type: 'signup',
        email,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/login%3Fverified%3D1`,
        },
      })
      if (resendError) {
        setResendError(authErrorUserMessage(resendError.message))
        setResendState('idle')
        return
      }
      setResendState('sent')
    } catch {
      setResendError('Bir hata oluştu. Tekrar deneyin.')
      setResendState('idle')
    }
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
      const { data, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          // After the user confirms, the callback exchanges the PKCE code and
          // lands on /login?verified=1 — a clear "your email is verified"
          // state instead of dropping them on the marketing page.
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/login%3Fverified%3D1`,
        },
      })

      if (authError) {
        setError(authErrorUserMessage(authError.message))
        setLoading(false)
        return
      }

      // E-posta doğrulaması gerekiyorsa oturum gelmez: kullanıcıya doğrulama
      // e-postası gönderildiğini bildiriyoruz; /login'e sessizce atmıyoruz
      // (orada ham "Email not confirmed" hatası alacaktı). Otomatik tekrar
      // gönderim YOK — rate limit süresini uzatmamak için.
      if (!data.session) {
        setSentConfirmation(true)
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

  if (sentConfirmation) {
    return (
      <div className="flex min-h-screen flex-col bg-bg-primary text-text-primary">
        <div className="flex-1 flex items-center justify-center px-4 sm:px-6 lg:px-8">
          <Card padding="none" className="w-full max-w-md elevated">
            <div className="p-6 text-center">
              <div className="w-12 h-12 rounded-full bg-brand-secondary/10 flex items-center justify-center text-brand-secondary mx-auto mb-4">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
              </div>
              <h2 className="text-2xl font-bold text-text-primary mb-2">
                Doğrulama E-postası Gönderildi
              </h2>
              <p className="text-sm text-text-secondary mb-6">
                <strong>{email}</strong> adresine doğrulama bağlantısı gönderildi. Hesabınızı
                aktifleştirmek için e-postadaki bağlantıya tıklayın ve ardından giriş yapın.
              </p>
              {resendError && (
                <p className="mb-4 text-sm text-color-error-strong" role="alert">{resendError}</p>
              )}
              {resendState === 'sent' ? (
                <p className="mb-4 text-sm text-color-success" role="status">
                  Doğrulama e-postası tekrar gönderildi. Birkaç dakika içinde gelmezse spam klasörünü kontrol edin.
                </p>
              ) : (
                <Button
                  variant="secondary"
                  className="mb-3 w-full"
                  loading={resendState === 'sending'}
                  onClick={() => void handleResend()}
                >
                  Doğrulama E-postasını Tekrar Gönder
                </Button>
              )}
              <Button variant="primary" className="w-full" onClick={() => router.push('/login')}>
                Giriş Sayfasına Git
              </Button>
            </div>
          </Card>
        </div>
      </div>
    )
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
              Hesap Oluştur
            </h2>
            <p className="text-sm text-text-secondary mb-6">
              Pilus&rsquo;a katılmaya başlayın.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label={translate('auth.email')}
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Input
                label={translate('auth.password')}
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
                <p className="text-sm text-color-error-strong mb-4">{error}</p>
              )}
              <Button
                type="submit"
                variant="primary"
                className="w-full"
                loading={loading}
              >
                Hesap Oluştur
              </Button>
            </form>

            <div className="mt-6 pt-6 border-t border-border-default">
              <p className="text-sm text-text-secondary text-center">
                Zaten hesabınız var mı?{' '}
                <a
                  href="/login"
                  className="text-brand-primary hover:text-brand-primary-hover font-medium"
                >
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