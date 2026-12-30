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

export default function ForgotPasswordPage() {
  const { translate } = useLocale()
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const { error: authError } = await supabase.auth.resetPasswordForEmail(
        email,
        {
          // The callback exchanges the PKCE code, then hands off to the
          // new-password form. Without `next`, the user would land on the
          // dashboard with the old password still active.
          redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
        }
      )

      if (authError) {
        setError(authErrorUserMessage(authError.message))
        setLoading(false)
        return
      }

      setSent(true)
      setLoading(false)
    } catch (err) {
      setError(translate('auth.generalError'))
      setLoading(false)
    }
  }

  if (sent) {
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
                E-posta Gönderildi
              </h2>
              <p className="text-sm text-text-secondary mb-6">
                Şifre sıfırlama bağlantısı e-posta adresinize gönderildi. Posta kutunuzu kontrol edin.
              </p>
              <Button variant="primary" className="w-full" onClick={() => router.push('/login')}>
                Giriş Sayfasına Dön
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
              Şifre Sıfırlama
            </h2>
            <p className="text-sm text-text-secondary mb-6">
              E-posta adresinizi girin, şifre sıfırlama bağlantısını gönderelim.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label={translate('auth.email')}
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              {error && (
                <p className="text-sm text-color-error-strong mb-4">{error}</p>
              )}
              <Button type="submit" variant="primary" className="w-full" loading={loading}>
                Bağlantı Gönder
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