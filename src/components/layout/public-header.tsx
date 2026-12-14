'use client'

import * as React from 'react'
import Link from 'next/link'

export interface PublicHeaderProps {
  className?: string
}

const navLinks = [
  { href: '#how-it-works', labelKey: 'nav.howItWorks' },
  { href: '#features', labelKey: 'nav.features' },
  { href: '#templates', labelKey: 'nav.templates' },
  { href: '#faq', labelKey: 'nav.faq' },
]

export function PublicHeader({ className }: PublicHeaderProps) {
  const [isMenuOpen, setIsMenuOpen] = React.useState(false)
  const [locale, setLocale] = React.useState<'tr' | 'en'>('tr')

  const toggleLocale = () => setLocale((l) => (l === 'tr' ? 'en' : 'tr'))

  return (
    <header
      className={[
        'fixed top-0 left-0 right-0 z-40 border-b border-border-default bg-bg-primary/90 backdrop-blur-md',
        className,
      ].filter(Boolean).join(' ')}
    >
      <div className="flex items-center justify-between px-4 sm:px-6 lg:px-8 h-16">
        <Link
          href="/"
          className="flex items-center gap-2 text-text-primary font-bold text-lg tracking-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2"
          aria-label="Pilus ana sayfa"
        >
          <span className="text-brand-primary font-bold">Pilus</span>
          <span className="text-text-secondary text-sm font-normal">.ai</span>
        </Link>

        <nav className="hidden md:flex items-center gap-6">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-text-secondary hover:text-text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2"
              onClick={() => setIsMenuOpen(false)}
            >
              {t(link.labelKey as any, locale)}
            </Link>
          ))}
          <Link
            href="/register"
            className="px-4 py-2 text-sm font-semibold text-white bg-brand-primary rounded-md hover:bg-brand-primary-hover transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2"
          >
            Ücretsiz Başla
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          <button
            onClick={toggleLocale}
            aria-label="Dili değiştir"
            aria-pressed={locale === 'tr'}
            className={[
              'flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium border border-border-default text-text-primary',
              'hover:bg-bg-tertiary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary transition-colors',
            ].filter(Boolean).join(' ')}
          >
            <span>{locale === 'en' ? 'EN' : 'TR'}</span>
          </button>
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-label={isMenuOpen ? 'Menüyü kapat' : 'Menüyü aç'}
            aria-expanded={isMenuOpen}
            className="md:hidden p-2 text-text-secondary hover:text-text-primary hover:bg-bg-tertiary rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {isMenuOpen ? (
                <>
                  <line x1="18" y1="6" x2="6" y2="6" />
                  <line x1="18" y1="12" x2="6" y2="12" />
                  <line x1="18" y1="18" x2="6" y2="18" />
                </>
              ) : (
                <>
                  <line x1="3" y1="12" x2="21" y2="12" />
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <line x1="3" y1="18" x2="21" y2="18" />
                </>
              )}
            </svg>
          </button>
        </div>
      </div>

      {isMenuOpen && (
        <div
          className="fixed inset-0 z-50 bg-bg-primary/95 backdrop-blur-sm"
          onClick={() => setIsMenuOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div className="flex flex-col items-center justify-center h-full gap-6 text-text-primary p-4 sm:p-6">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-xl font-medium text-text-secondary hover:text-text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
                onClick={() => setIsMenuOpen(false)}
              >
                {t(link.labelKey as any, locale)}
              </Link>
            ))}
            <Link
              href="/register"
              className="px-6 py-3 text-sm font-semibold text-white bg-brand-primary rounded-lg hover:bg-brand-primary-hover transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
            >
              Ücretsiz Başla
            </Link>
            <div className="mt-6 flex items-center gap-4">
              <button
                onClick={toggleLocale}
                aria-label="Dili değiştir"
                className="text-sm font-medium text-text-secondary hover:text-text-primary transition-colors"
              >
                {locale === 'en' ? 'EN' : 'TR'}
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  )
}

function t(key: string, locale: 'tr' | 'en'): string {
  const dict: Record<string, Record<'tr' | 'en', string>> = {
    'nav.howItWorks': { tr: 'Nasıl Çalışır', en: 'How It Works' },
    'nav.features': { tr: 'Özellikler', en: 'Features' },
    'nav.templates': { tr: 'Şablonlar', en: 'Templates' },
    'nav.faq': { tr: 'SSS', en: 'FAQ' },
  }
  return dict[key]?.[locale] ?? dict[key]?.tr ?? key
}
