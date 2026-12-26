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
  const [workspaces, setWorkspaces] = useState<any[]>([])
  const [workspacesLoaded, setWorkspacesLoaded] = useState(false)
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

  const loadWorkspaces = async () => {
    const { data: workspaces, error } = await supabase
      .from('business_workspaces')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      console.error(error)
    } else {
      setWorkspaces(workspaces || [])
    }
    setWorkspacesLoaded(true)
  }

  useEffect(() => {
    loadWorkspaces()
  }, [])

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
      <header className="border-b border-border bg-bg-primary/90 backdrop-blur-md sticky top-0 z-40">
        <div className="flex items-center justify-between px-4 sm:px-6 lg:px-8 h-16">
          <div className="flex items-center gap-2">
            <span className="text-text-primary font-bold text-lg tracking-tight">
              Pilus
            </span>
            <span className="text-text-secondary text-sm font-normal ml-1">
              .ai
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => router.push('/dashboard/catalog')}>
              Katalog
            </Button>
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
                <h1 className="text-2xl font-bold text-text-primary break-words">
                  Merhaba, {user.user_metadata?.full_name || user.email}
                </h1>
                <p className="text-sm text-text-secondary">
                  E-posta: {user.email}
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 rounded-lg border border-border bg-bg-secondary">
                <span className="text-sm text-text-secondary">Hesap Durumu</span>
                <span className="text-xs font-bold text-brand-secondary bg-brand-secondary/10 px-2 py-0.5 rounded-full">
                  Etkin
                </span>
              </div>
              <div className="flex items-center justify-between p-4 rounded-lg border border-border bg-bg-secondary">
                <span className="text-sm text-text-secondary">Kayıt Tarihi</span>
                <span className="text-sm text-text-secondary">
                  {new Date(user.created_at).toLocaleDateString('tr-TR')}
                </span>
              </div>
            </div>

            <div className="mt-8">
              <h3 className="text-lg font-bold text-text-primary">
                İşletmeler
              </h3>
              {workspacesLoaded && workspaces.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8">
                  <div className="w-16 h-16 rounded-full bg-bg-tertiary flex items-center justify-center text-text-muted mb-4">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                      <rect x="7" y="7" width="10" height="10" rx="4" ry="4" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-bold text-text-primary">Henüz İşletme Yok</h3>
                  <p className="text-sm text-text-secondary">İlk işletmenizi oluşturun.</p>
                  <Button variant="secondary" className="mt-4 w-full" onClick={() => router.push('/dashboard/workspace')}>
                    Yeni İşletme Oluştur
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {workspaces.map((workspace) => (
                    <Card key={workspace.id} padding="none" className="hover:border-brand-primary/50 hover:shadow-md transition-colors cursor-pointer" onClick={() => router.push(`/dashboard/workspace/${workspace.id}`)}>
                      <div className="p-6 flex flex-col gap-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-lg bg-bg-tertiary flex items-center justify-center">
                              {workspace.logo_url ? (
                                <img src={workspace.logo_url} alt="Logo" className="w-8 h-8 rounded-md object-cover" />
                              ) : (
                                <span className="text-text-secondary text-sm font-medium">{workspace.name.charAt(0)}</span>
                              )}
                            </div>
                            <div className="min-w-0">
                              <h3 className="text-lg font-bold text-text-primary truncate">{workspace.name}</h3>
                              <p className="text-sm text-text-secondary truncate">{workspace.sector}</p>
                            </div>
                          </div>
                          <span className="text-xs font-bold text-brand-secondary bg-brand-secondary/10 px-2 py-0.5 rounded-full">
                            {workspace.brand_voice}
                          </span>
                        </div>
                        <p className="text-sm text-text-secondary leading-relaxed">{workspace.description}</p>
                        <div className="mt-4 flex items-center justify-between">
                          <span className="text-xs text-text-muted">
                            {new Date(workspace.created_at).toLocaleDateString('tr-TR')}
                          </span>
                          <Button variant="ghost" size="sm" onClick={() => router.push(`/dashboard/workspace/${workspace.id}`)}>
                            Düzenle
                          </Button>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
              {workspacesLoaded && workspaces.length === 0 && (
                <div className="mt-8 flex justify-center">
                  <Button variant="secondary" className="w-full sm:w-auto" onClick={() => router.push('/dashboard/workspace')}>
                    Yeni İşletme Oluştur
                  </Button>
                </div>
              )}
            </div>
          </Card>
        </div>
      </main>
    </div>
  )
}