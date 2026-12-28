'use client'

// Desktop dashboard sidebar (≥768px): logo, product navigation, business
// management links and the account block with logout. Hidden on mobile,
// where DashboardMobileNav takes over.

import * as React from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase/client'
import { BUSINESS_NAV, PRIMARY_NAV } from './nav-items'
import { LogOutIcon } from './icons'

export function DashboardSidebar() {
  const router = useRouter()
  const pathname = usePathname()
  const [email, setEmail] = React.useState<string | null>(null)

  React.useEffect(() => {
    let mounted = true

    supabase.auth.getUser().then(({ data: { user } }) => {
      if (mounted) setEmail(user?.email ?? null)
    })

    return () => {
      mounted = false
    }
  }, [])

  const handleLogout = async () => {
    // The layout-wide onAuthStateChange listener performs the redirect.
    await supabase.auth.signOut()
  }

  const renderLink = (item: (typeof PRIMARY_NAV)[number]) => {
    const active = item.match(pathname)
    const Icon = item.icon
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={active ? 'page' : undefined}
        className={[
          'flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-offset-2',
          active
            ? 'bg-soft text-brand-primary'
            : 'text-text-secondary hover:bg-bg-secondary hover:text-text-primary',
        ].join(' ')}
      >
        <Icon size={18} className={active ? 'text-brand-primary' : 'text-text-muted'} />
        {item.label}
      </Link>
    )
  }

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r border-border bg-surface md:flex">
      {/* Logo */}
      <div className="flex h-16 shrink-0 items-center px-5">
        <Link
          href="/dashboard"
          aria-label="PILUS paneli"
          className="flex items-baseline gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-offset-2 rounded-md"
        >
          <span className="text-lg font-bold tracking-tight text-brand-primary">Pilus</span>
          <span className="text-sm font-normal text-text-secondary">.ai</span>
        </Link>
      </div>

      {/* Product navigation */}
      <nav aria-label="Ana gezinme" className="flex-1 overflow-y-auto px-3 py-4">
        <div className="space-y-1">{PRIMARY_NAV.map(renderLink)}</div>

        <div className="my-4 border-t border-border" aria-hidden="true" />

        <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
          İşletme Yönetimi
        </p>
        <div className="space-y-1">{BUSINESS_NAV.map(renderLink)}</div>
      </nav>


      {/* Account */}
      <div className="shrink-0 border-t border-border p-4">
        <div className="mb-3 flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-soft text-xs font-bold text-brand-primary">
            {(email ?? '?').charAt(0).toUpperCase()}
          </div>
          <p className="min-w-0 truncate text-xs text-text-secondary" title={email ?? undefined}>
            {email ?? 'Hesabım'}
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex h-9 w-full items-center gap-2 rounded-lg px-3 text-sm font-medium text-text-secondary transition-colors hover:bg-bg-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-offset-2"
        >
          <LogOutIcon size={16} className="text-text-muted" />
          Çıkış Yap
        </button>
      </div>
    </aside>
  )
}
