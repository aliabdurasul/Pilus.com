'use client'

import * as React from 'react'
import { useLocale } from '@/components/i18n/locale-provider'

const useCases = [
  {
    titleKey: 'useCases.litReview.title',
    descKey: 'useCases.litReview.desc',
    segmentKey: 'useCases.litReview.segment',
  },
  {
    titleKey: 'useCases.phd.title',
    descKey: 'useCases.phd.desc',
    segmentKey: 'useCases.phd.segment',
  },
  {
    titleKey: 'useCases.lab.title',
    descKey: 'useCases.lab.desc',
    segmentKey: 'useCases.lab.segment',
  },
  {
    titleKey: 'useCases.grants.title',
    descKey: 'useCases.grants.desc',
    segmentKey: 'useCases.grants.segment',
  },
]

export interface UseCasesProps {
  className?: string
}

export function UseCases({ className }: UseCasesProps) {
  const { translate } = useLocale()
  return (
    <section id="use-cases" className={`px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20 ${className ?? ''}`}>
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 mb-4">
            {translate('useCases.title' as any)}
          </h2>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto">
            {translate('useCases.subtitle' as any)}
          </p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {useCases.map((uc, idx) => (
            <article
              key={uc.titleKey}
              className="p-6 rounded-xl border border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm transition-colors duration-200"
            >
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold text-blue-600 bg-blue-50 border border-blue-100">
                {translate(uc.segmentKey as any)}
              </span>
              <h3 className="text-lg font-semibold text-slate-900 mt-3 mb-2">
                {translate(uc.titleKey as any)}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {translate(uc.descKey as any)}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
