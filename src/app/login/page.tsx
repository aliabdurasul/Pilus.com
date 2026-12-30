'use client'

import * as React from 'react'
import { Suspense, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { supabase } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card } from '@/components/ui/card'
import { useLocale } from '@/lib/i18n-context'
import { authErrorUserMessage } from '@/lib/auth-errors'

function LoginForm() {
  const { translate } = useLocale()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // E-posta doğrulaması tamamlandıktan sonra /auth/callback buraya
  // ?verified=1 ile yönlendirir — net bir başarı durumu gösteriyoruz.
  // auth_error=1 ise takas başarısızdır: hata mesajı, başarı banner'ı değil.
  const verified = searchParams.get('verified') === '1'
  const authError = searchParams.get('auth_error') === '1'

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const { error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (authError) {
        setError(authErrorUserMessage(authError.message))
        setLoading(false)
        return
      }

      router.push('/dashboard')
      router.refresh()
    } catch (err) {
      setError(translate('auth.generalError'))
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
              {translate('auth.login')}
            </h2>
            <p className="text-sm text-text-secondary mb-6">
              {translate('auth.loginDescription')}
            </p>

            {authError && (
              <p
                className="mb-4 rounded-lg border border-color-error bg-color-error/10 p-3 text-sm text-color-error-strong"
                role="alert"
              >
                Bağlantı geçersiz veya süresi dolmuş. Lütfen yeni bir bağlantı isteyip tekrar deneyin.
              </p>
            )}
            {!authError && verified && (
              <p
                className="mb-4 rounded-lg border border-color-success bg-color-success/10 p-3 text-sm text-color-success-strong"
                role="status"
              >
                E-posta adresiniz doğrulandı. Artık giriş yapabilirsiniz.
              </p>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label={translate('auth.email')}
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={error && 'email'}
              />
              <Input
                label={translate('auth.password')}
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={error && 'password'}
              />
              {error && (
                <p className="text-sm text-color-error-strong mb-4" role="alert">
                  {error}
                </p>
              )}
              <Button
                type="submit"
                variant="primary"
                className="w-full"
                loading={loading}
              >
                {translate('auth.signIn')}
              </Button>
            </form>

            <div className="mt-6 pt-6 border-t border-border-default space-y-2">
              <p className="text-sm text-text-secondary text-center">
                {translate('auth.noAccount')}{' '}
                <a
                  href="/register"
                  className="text-brand-primary hover:text-brand-primary-hover font-medium"
                >
                  {translate('auth.signUp')}
                </a>
              </p>
              <p className="text-sm text-text-secondary text-center">
                <a
                  href="/forgot-password"
                  className="text-brand-primary hover:text-brand-primary-hover font-medium"
                >
                  {translate('auth.forgotPassword')}
                </a>
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen items-center justify-center bg-bg-primary text-text-primary">
        <p className="text-sm text-text-secondary" role="status">Yükleniyor…</p>
      </div>
    }>
      <LoginForm />
    </Suspense>
  )
}