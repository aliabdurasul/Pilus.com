'use client'

import * as React from 'react'
import { useLocale } from '@/components/i18n/locale-provider'

export interface FeatureCardProps {
  icon: React.ElementType
  titleKey: string
  descKey: string
}

const ICONS: Record<string, React.ElementType> = {
  Gene: () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 2L3 7l6 9 6-9-9-5z" />
      <circle cx="12" cy="16" r="2" />
    </svg>
  ),
  Organism: () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 15V4a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h7" />
      <path d="M16 17V5" />
      <path d="M10 21V7" />
      <path d="M8 21h8" />
    </svg>
  ),
  Graph: () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 2v20M2 12h20" />
      <circle cx="5" cy="5" r="1" fill="currentColor" />
      <circle cx="19" cy="19" r="1" fill="currentColor" />
      <circle cx="19" cy="5" r="1" fill="currentColor" />
      <circle cx="5" cy="19" r="1" fill="currentColor" />
    </svg>
  ),
  Analytics: () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="18" y1="20" x2="18" y2="10" />
      <line x1="12" y1="20" x2="12" y2="4" />
      <line x1="6" y1="20" x2="6" y2="14" />
    </svg>
  ),
  Sparkle: () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 1L3 5l6 4 4 6-1-10L19 5l-6-4z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ),
  Productivity: () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 2L2 7l10 5 10-5-10-5z" />
      <path d="M2 17l10 5 10-5" />
      <path d="M12 12L2 17l10-5" />
    </svg>
  ),
}

export function FeatureCard({ icon: Icon, titleKey, descKey }: FeatureCardProps) {
  const { translate } = useLocale()
  return (
    <article className="group relative p-6 rounded-xl border border-slate-200 bg-white hover:border-slate-300 hover:shadow-md transition-colors duration-200 focus-within:outline-none focus-within:ring-2 focus-within:ring-blue-600 focus-within:ring-offset-2">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600 group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors">
          <Icon />
        </div>
      </div>
      <h3 className="text-lg font-semibold text-slate-900 mb-2">{translate(titleKey as any)}</h3>
      <p className="text-sm text-slate-600 leading-relaxed">{translate(descKey as any)}</p>
    </article>
  )
}

const features = [
  { icon: 'Gene', titleKey: 'features.gene.title', descKey: 'features.gene.desc' },
  { icon: 'Organism', titleKey: 'features.organisms.title', descKey: 'features.organisms.desc' },
  { icon: 'Graph', titleKey: 'features.graph.title', descKey: 'features.graph.desc' },
  { icon: 'Analytics', titleKey: 'features.analytics.title', descKey: 'features.analytics.desc' },
  { icon: 'Sparkle', titleKey: 'features.suggestions.title', descKey: 'features.suggestions.desc' },
  { icon: 'Productivity', titleKey: 'features.productivity.title', descKey: 'features.productivity.desc' },
]

export interface FeaturesSectionProps {
  className?: string
}

export function FeaturesSection({ className }: FeaturesSectionProps) {
  const { translate } = useLocale()
  return (
    <section id="features" className={className}>
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 mb-4">
            {translate('features.title' as any)}
          </h2>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto">
            {translate('features.subtitle' as any)}
          </p>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {features.map((feature, idx) => (
            <FeatureCard
              key={feature.titleKey}
              icon={ICONS[feature.icon]}
              titleKey={feature.titleKey}
              descKey={feature.descKey}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
