'use client'

import * as React from 'react'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { useLocale } from '@/lib/i18n-context'

export default function RegisterPage() {
  const { translate } = useLocale()
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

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
      const { error: authError } = await supabase.auth.signUp({
        email,
        password,
      })

      if (authError) {
        setError(authError.message)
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
        <Card className="w-full max-w-md elevated">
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
              <Input
                label={translate('auth.confirmPassword')}
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                error={error && 'confirmPassword'}
              />
              {error && (
                <p className="text-sm text-brand-accent mb-4">{error}</p>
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