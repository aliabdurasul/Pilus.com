'use client'

// Screen 4 — Settings. Links to the existing workspace and catalog screens,
// shows the real account info from the current Supabase session and reuses
// the existing logout mechanism (signOut + layout-wide auth listener).
// No new profile system or backend is introduced here.

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { DashboardHeader } from '@/components/dashboard/dashboard-header'
import {
  BookOpenIcon,
  BuildingIcon,
  ChevronRightIcon,
  LogOutIcon,
  UserIcon,
} from '@/components/dashboard/icons'

type AccountInfo = {
  email: string
  fullName: string | null
  createdAt: string | null
}

export default function SettingsPage() {
  const router = useRouter()
  const [account, setAccount] = React.useState<AccountInfo | null>(null)
  const [loggingOut, setLoggingOut] = React.useState(false)

  React.useEffect(() => {
    let mounted = true

    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!mounted || !user) return
      setAccount({
        email: user.email ?? '',
        fullName: user.user_metadata?.full_name ?? null,
        createdAt: user.created_at ?? null,
      })
    })

    return () => {
      mounted = false
    }
  }, [])

  const handleLogout = async () => {
    setLoggingOut(true)
    // Existing mechanism: signOut triggers the layout-wide auth listener,
    // which redirects to /login.
    await supabase.auth.signOut()
  }

  const managementLinks = [
    {
      label: 'İşletme bilgileri',
      description: 'İşletme adınızı, sektörünüzü ve marka kimliğinizi yönetin.',
      icon: BuildingIcon,
      href: '/dashboard/workspace',
    },
    {
      label: 'Ürün ve hizmetler',
      description: 'İçeriklerinizde kullanılacak kataloğunuzu yönetin.',
      icon: BookOpenIcon,
      href: '/dashboard/catalog',
    },
  ]

  return (
    <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mx-auto max-w-3xl">
        <DashboardHeader title="Ayarlar" />

        {/* İşletme yönetimi bağlantıları */}
        <section aria-label="İşletme yönetimi" className="rounded-2xl border border-border bg-surface">
          {managementLinks.map((link, index) => {
            const Icon = link.icon
            return (
              <button
                key={link.href}
                type="button"
                onClick={() => router.push(link.href)}
                className={[
                  'flex w-full items-center gap-4 p-4 text-left transition-colors hover:bg-bg-primary sm:p-5',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-border-focus',
                  index > 0 && 'border-t border-border',
                ].filter(Boolean).join(' ')}
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-bg-secondary text-text-secondary">
                  <Icon size={18} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-text-primary">{link.label}</p>
                  <p className="mt-0.5 text-sm text-text-secondary">{link.description}</p>
                </div>
                <ChevronRightIcon size={18} className="shrink-0 text-text-muted" />
              </button>
            )
          })}
        </section>

        {/* Hesap — mevcut oturum verisinden okunur, düzenleme yok. */}
        <section aria-labelledby="account-title" className="mt-6">
          <h2 id="account-title" className="mb-3 text-sm font-semibold uppercase tracking-wider text-text-muted">
            Hesap
          </h2>
          <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
            <div className="flex items-center gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-soft text-brand-primary">
                <UserIcon size={20} />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-text-primary">
                  {account?.fullName || 'Hesabım'}
                </p>
                <p className="truncate text-sm text-text-secondary">{account?.email ?? '—'}</p>
              </div>
            </div>
            {account?.createdAt && (
              <p className="mt-4 border-t border-border pt-4 text-xs text-text-muted">
                Üyelik tarihi:{' '}
                {new Date(account.createdAt).toLocaleDateString('tr-TR')}
              </p>
            )}
          </div>
        </section>

        {/* Çıkış */}
        <section aria-labelledby="logout-title" className="mt-6">
          <h2 id="logout-title" className="mb-3 text-sm font-semibold uppercase tracking-wider text-text-muted">
            Oturum
          </h2>
          <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="flex items-center gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-bg-secondary text-text-secondary">
                <LogOutIcon size={18} />
              </div>
              <div>
                <p className="text-sm font-semibold text-text-primary">Çıkış yap</p>
                <p className="text-sm text-text-secondary">Hesabınızdan güvenle çıkış yapın.</p>
              </div>
            </div>
            <Button
              variant="secondary"
              loading={loggingOut}
              onClick={handleLogout}
              className="shrink-0"
            >
              Çıkış Yap
            </Button>
          </div>
        </section>
      </div>
    </main>
  )
}
