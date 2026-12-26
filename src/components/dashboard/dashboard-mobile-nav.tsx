'use client'

// Mobile dashboard navigation (<768px): a compact sticky top header with the
// logo, plus a fixed bottom tab bar with the primary product navigation.
// The business links (İşletmeler, Katalog) remain reachable via Settings.

import * as React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { PRIMARY_NAV } from './nav-items'

export function DashboardMobileNav() {
  const pathname = usePathname()

  return (
    <>
      {/* Compact top header */}
      <header className="sticky top-0 z-40 border-b border-border bg-bg-primary/90 backdrop-blur-md md:hidden">
        <div className="flex h-14 items-center px-4">
          <Link
            href="/dashboard"
            aria-label="PILUS paneli"
            className="flex items-baseline gap-1 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            <span className="text-lg font-bold tracking-tight text-brand-primary">Pilus</span>
            <span className="text-sm font-normal text-text-secondary">.ai</span>
          </Link>
        </div>
      </header>

      {/* Bottom tab bar */}
      <nav
        aria-label="Ana gezinme"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface md:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <div className="grid grid-cols-4">
          {PRIMARY_NAV.map((item) => {
            const active = item.match(pathname)
            const Icon = item.icon
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={[
                  'flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-border-focus',
                  active ? 'text-brand-primary' : 'text-text-secondary',
                ].join(' ')}
              >
                <Icon size={20} />
                {item.label}
              </Link>
            )
          })}
        </div>
      </nav>
    </>
  )
}
