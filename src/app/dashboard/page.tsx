'use client'

import * as React from 'react'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

export default function DashboardPage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true

    const loadUser = async () => {
      const { data: { session } } = await supabase.auth.getSession()

      if (mounted) {
        setUser(session?.user ?? null)
        setLoading(false)
      }
    }

    loadUser()

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (mounted) {
        setUser(session?.user ?? null)
        setLoading(false)

        if (event === 'SIGNED_OUT') {
          router.push('/login')
        }
      }
    })

    return () => {
      mounted = false
      authListener.subscription.unsubscribe()
    }
  }, [router])

  const handleLogout = async () => {
    await supabase.auth.signOut()
  }

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col bg-bg-primary text-text-primary">
        <div className="flex-1 flex items-center justify-center px-4">
          <div className="flex flex-col items-center gap-4">
            <div className="h-8 w-8 rounded-full bg-brand-secondary flex items-center justify-center">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12a9 9 0 0 1-9 9 9 9 0 0 1-9-9 9 9 0 0 1 9-9 9 9 0 0 1 9 9z"></path>
                <circle cx="12" cy="12" r="3"></circle>
              </svg>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!user) {
    router.push('/login')
    return null
  }

  return (
    <div className="flex min-h-screen flex-col bg-bg-primary text-text-primary">
      <header className="border-b border-border-default bg-bg-primary/90 backdrop-blur-md sticky top-0 z-40">
        <div className="flex items-center justify-between px-4 sm:px-6 lg:px-8 h-16">
          <div className="flex items-center gap-2">
            <span className="text-brand-primary font-bold text-lg tracking-tight">
              Pilus
            </span>
            <span className="text-text-secondary text-sm font-normal ml-1">
              .ai
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => {}}>
              Profil
            </Button>
            <Button variant="secondary" size="sm" onClick={handleLogout}>
              Çıkış Yap
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 px-4 sm:px-6 lg:px-8 py-8">
        <div className="max-w-2xl mx-auto">
          <Card className="p-6 elevated">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-2xl font-bold text-text-primary">
                  Merhaba, {user.user_metadata?.full_name || user.email}
                </h1>
                <p className="text-sm text-text-secondary">
                  E-posta: {user.email}
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 rounded-lg border border-border-default bg-bg-secondary">
                <span className="text-sm text-text-secondary">Hesap Durumu</span>
                <span className="text-xs font-bold text-brand-secondary bg-brand-secondary/10 px-2 py-0.5 rounded-full">
                  Etkin
                </span>
              </div>
              <div className="flex items-center justify-between p-4 rounded-lg border border-border-default bg-bg-secondary">
                <span className="text-sm text-text-secondary">Kayıt Tarihi</span>
                <span className="text-sm text-text-muted">
                  {new Date(user.created_at).toLocaleDateString('tr-TR')}
                </span>
              </div>
            </div>

            <div className="mt-8">
              <h3 className="text-lg font-bold text-text-primary mb-4">
                İşlemler
              </h3>
              <div className="space-y-3">
                <Button variant="secondary" className="w-full" onClick={() => {}}>
                  Yeni Reel Oluştur (Yakında)
                </Button>
                <Button variant="ghost" className="w-full" onClick={() => {}}>
                  Geçmiş İçerikler (Yakında)
                </Button>
              </div>
            </div>
          </Card>
        </div>
      </main>
    </div>
  )
  }