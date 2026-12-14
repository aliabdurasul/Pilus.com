'use client'

import * as React from 'react'
import { useLocale } from '@/components/i18n/locale-provider'

const suggestions = [
  {
    titleKey: 'suggestion.transitive.title',
    descKey: 'suggestion.transitive.desc',
    confidenceKey: 'suggestion.transitive.confidence',
  },
  {
    titleKey: 'suggestion.organism.title',
    descKey: 'suggestion.organism.desc',
    confidenceKey: 'suggestion.organism.confidence',
  },
  {
    titleKey: 'suggestion.coauthor.title',
    descKey: 'suggestion.coauthor.desc',
    confidenceKey: 'suggestion.coauthor.confidence',
  },
]

export interface SmartSuggestionsProps {
  className?: string
}

export function SmartSuggestions({ className }: SmartSuggestionsProps) {
  const { translate } = useLocale()
  return (
    <section id="smart-suggestions" className={`bg-slate-50 px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20 ${className ?? ''}`}>
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 mb-4">
            {translate('smartSuggestions.title' as any)}
          </h2>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto">
            {translate('smartSuggestions.subtitle' as any)}
          </p>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {suggestions.map((s, idx) => (
            <article key={s.titleKey} className="p-6 rounded-xl border border-slate-200 bg-white flex flex-col">
              <div className="flex items-start justify-between mb-4">
                <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 1L3 5l6 4 4 6-1-10L19 5l-6-4z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                </div>
                <span className="text-xs font-semibold bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded">
                  {translate(s.confidenceKey as any)}
                </span>
              </div>
              <h3 className="text-lg font-semibold text-slate-900 mb-2">
                {translate(s.titleKey as any)}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {translate(s.descKey as any)}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
