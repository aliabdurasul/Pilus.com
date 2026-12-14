'use client'

import Link from 'next/link'
import { useLocale } from '@/lib/i18n-context'

export function Hero() {
  const { translate } = useLocale()
  return (
    <section id="hero" className="relative pt-20 sm:pt-24 lg:pt-32 pb-16 sm:pb-24 lg:pb-32 overflow-hidden">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-primary/10 text-brand-primary text-xs font-medium border border-brand-primary/20 mb-6">
            <span className="w-2 h-2 rounded-full bg-brand-primary animate-pulse" />
            {translate('hero.trustLine1')}
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-text-primary tracking-tight leading-tight mb-6 text-balance">
            {translate('hero.headline')}
          </h1>
          <p className="text-lg sm:text-xl text-text-secondary max-w-2xl mx-auto leading-relaxed mb-10">
            {translate('hero.subhead')}
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/register"
              className="flex items-center justify-center gap-2 px-8 py-4 text-base font-semibold text-white bg-brand-primary rounded-xl hover:bg-brand-primary-hover active:bg-brand-primary-active transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2"
            >
              {translate('hero.primaryCta')}
            </Link>
            <Link
              href="#how-it-works"
              className="flex items-center justify-center gap-2 px-8 py-4 text-base font-semibold text-text-primary border border-border-default bg-bg-secondary rounded-xl hover:bg-bg-tertiary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2"
            >
              {translate('hero.secondaryCta')}
            </Link>
          </div>
          <div className="mt-10 flex flex-wrap justify-center gap-6 text-xs text-text-muted">
            <span className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-secondary" />
              {translate('hero.trustLine2')}
            </span>
            <span className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-secondary" />
              {translate('hero.trustLine3')}
            </span>
          </div>
        </div>
        <div className="mt-16 sm:mt-20 relative">
          <div className="relative mx-auto max-w-sm sm:max-w-md lg:max-w-lg">
            <div className="absolute -inset-1 bg-brand-primary/20 blur-xl rounded-2xl" />
            <div className="relative rounded-2xl border border-border-default bg-bg-secondary shadow-lg overflow-hidden">
              <div className="h-64 sm:h-80 lg:h-96 bg-bg-tertiary flex items-center justify-center">
                <svg className="w-full h-full text-text-muted" viewBox="0 0 600 800" preserveAspectRatio="xMidYMid cover">
                  <defs>
                    <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" style={{ stopColor: '#D47A3A', stopOpacity: 0.2 }} />
                      <stop offset="100%" style={{ stopColor: '#3A7D6B', stopOpacity: 0.1 }} />
                    </linearGradient>
                  </defs>
                  <rect width="600" height="800" fill="url(#grad1)" rx="24" />
                  <circle cx="300" cy="320" r="110" fill="rgba(28,28,28,0.15)" />
                  <rect x="200" y="460" width="200" height="120" fill="rgba(255,255,255,0.6)" rx="8" />
                  <text x="300" y="330" fontFamily="Inter, sans-serif" fontSize="16" fill="#1C1C1C" textAnchor="middle" fontWeight="600">Reel Önizleme</text>
                  <text x="300" y="540" fontFamily="Inter, sans-serif" fontSize="14" fill="#525252" textAnchor="middle">Fotoğraf → Video</text>
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
