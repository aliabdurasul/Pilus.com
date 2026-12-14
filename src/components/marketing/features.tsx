'use client'

import { useLocale } from '@/lib/i18n-context'
import type { TranslationKey } from '@/lib/i18n'

const features = [
  {
    titleKey: 'features.photoToReel.title',
    descKey: 'features.photoToReel.desc',
    icon: 'camera',
  },
  {
    titleKey: 'features.aiCopy.title',
    descKey: 'features.aiCopy.desc',
    icon: 'sparkles',
  },
  {
    titleKey: 'features.businessFit.title',
    descKey: 'features.businessFit.desc',
    icon: 'store',
  },
  {
    titleKey: 'features.instagram.title',
    descKey: 'features.instagram.desc',
    icon: 'instagram',
  },
  {
    titleKey: 'features.preview.title',
    descKey: 'features.preview.desc',
    icon: 'eye',
  },
  {
    titleKey: 'features.approval.title',
    descKey: 'features.approval.desc',
    icon: 'shield',
  },
]

const ICONS: Record<string, React.FC> = {
  camera: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 3a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4z" />
      <rect x="7" y="7" width="10" height="10" />
    </svg>
  ),
  sparkles: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 1L3 5l6 4 4 6-1-10L19 5l-6-4z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ),
  store: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15V4a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h7" />
      <path d="M16 17V5" />
      <path d="M10 21V7" />
      <path d="M8 21h8" />
    </svg>
  ),
  instagram: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="17.5" x2="17.51" y2="17.5" />
    </svg>
  ),
  eye: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ),
  shield: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  ),
}

export function Features() {
  const { translate } = useLocale()
  return (
    <section id="features" className="py-16 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-text-primary tracking-tight mb-4">
            {translate('features.title')}
          </h2>
          <p className="text-lg text-text-secondary max-w-2xl mx-auto leading-relaxed">
            {translate('features.subtitle')}
          </p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f, i) => {
            const Icon = ICONS[f.icon]
            return (
              <article key={f.titleKey} className="p-6 rounded-xl border border-border-default bg-bg-primary hover:border-brand-primary/50 transition-colors">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-8 h-8 rounded-md bg-brand-primary/10 flex items-center justify-center text-brand-primary">
                    <Icon />
                  </div>
                </div>
                <h3 className="text-lg font-semibold text-text-primary mb-2">
                  {translate(f.titleKey as TranslationKey)}
                </h3>
                <p className="text-sm text-text-secondary leading-relaxed">
                  {translate(f.descKey as TranslationKey)}
                </p>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
