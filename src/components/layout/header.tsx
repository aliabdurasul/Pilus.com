'use client'

import * as React from 'react'
import Link from 'next/link'
import { useLocale } from '@/components/i18n/locale-provider'

export interface HeaderProps {
  className?: string
}

function Logo() {
  return (
    <svg
      width="32"
      height="32"
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Pilus"
    >
      <path
        d="M8 4L16 28L24 4H8Z"
        fill="#0F172A"
      />
      <path
        d="M16 28L16 4M16 4L24 28M16 4L8 28"
        stroke="#0F172A"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="16" cy="16" r="2" fill="#0F172A" />
    </svg>
  )
}

const navLinks = [
  { href: '#features', key: 'nav.features' },
  { href: '#use-cases', key: 'nav.useCases' },
  { href: '#how-it-works', key: 'nav.howItWorks' },
  { href: '#pre-print', key: 'nav.prePrint' },
  { href: '#faq', key: 'nav.faq' },
]

export function Header({ className }: HeaderProps) {
  const { locale, setLocale, translate } = useLocale()
  const [isOpen, setIsOpen] = React.useState(false)

  const toggleLanguage = () => setLocale(locale === 'en' ? 'tr' : 'en')

  return (
    <header
      className={`
        fixed top-0 left-0 right-0 z-40
        border-b border-slate-200 bg-white/95 backdrop-blur-md
        ${className ?? ''}
      `}
    >
      <div className="flex items-center justify-between px-4 sm:px-6 lg:px-8 h-16">
        <Link
          href="/"
          className="flex items-center gap-2 text-slate-900 font-bold text-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
          aria-label="Pilus home"
        >
          <Logo />
          <span className="tracking-tight">Pilus</span>
        </Link>

        <nav className="hidden md:flex items-center gap-6">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors focus-visible:outline-none focus-visible:underline"
              onClick={() => setIsOpen(false)}
            >
              {translate(link.key as any)}
            </Link>
          ))}
          <Link
            href="https://pilus.app"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors focus-visible:outline-none focus-visible:underline"
          >
            {translate('cta.launchApp' as any)}
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          <button
            onClick={toggleLanguage}
            aria-label={translate('aria.langSwitch' as any)}
            aria-pressed={locale === 'tr'}
            className={`
              flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium
              border border-slate-200 text-slate-900
              hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900
              transition-colors
            `}
          >
            <span>{locale === 'en' ? translate('lang.en' as any) : translate('lang.tr' as any)}</span>
            <span>{locale === 'en' ? 'EN' : 'TR'}</span>
          </button>
          <a
            href="https://pilus.app"
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 text-sm font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2 transition-colors"
          >
            Launch App
          </a>
          <button
            onClick={() => setIsOpen(!isOpen)}
            aria-label={isOpen ? translate('aria.closeMenu' as any) : translate('aria.menu' as any)}
            aria-expanded={isOpen}
            className="md:hidden p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 transition-colors"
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
              {isOpen ? (
                <g>
                  <line x1="18" y1="6" x2="6" y2="6" />
                  <line x1="18" y1="12" x2="6" y2="12" />
                  <line x1="18" y1="18" x2="6" y2="18" />
                </g>
              ) : (
                <g>
                  <line x1="3" y1="12" x2="21" y2="12" />
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <line x1="3" y1="18" x2="21" y2="18" />
                </g>
              )}
            </svg>
          </button>
        </div>
      </div>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/95 backdrop-blur-sm"
          onClick={() => setIsOpen(false)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setIsOpen(false)
          }}
          role="dialog"
          aria-modal="true"
        >
          <div className="absolute top-4 right-4">
            <button
              onClick={() => setIsOpen(false)}
              className="p-2 text-white hover:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              aria-label={translate('aria.closeMenu' as any)}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
          <nav className="flex flex-col items-center justify-center h-full gap-6 text-white">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-xl font-medium hover:text-slate-300 transition-colors focus-visible:outline-none focus-visible:underline"
                onClick={() => setIsOpen(false)}
              >
                {translate(link.key as any)}
              </Link>
            ))}
            <Link
              href="https://pilus.app"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xl font-medium hover:text-slate-300 transition-colors focus-visible:outline-none focus-visible:underline"
            >
              {translate('cta.launchApp' as any)}
            </Link>
            <div className="mt-8 flex items-center gap-4 text-slate-300">
              <button
                onClick={toggleLanguage}
                aria-label={translate('aria.langSwitch' as any)}
                className="text-sm font-medium hover:text-white transition-colors focus-visible:outline-none focus-visible:underline"
              >
                {locale === 'en' ? 'EN' : 'TR'}
              </button>
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}
