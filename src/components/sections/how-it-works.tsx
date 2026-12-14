'use client'

import * as React from 'react'
import { useLocale } from '@/components/i18n/locale-provider'

const steps = [
  {
    number: '01',
    titleKey: 'howItWorks.step1.title',
    descKey: 'howItWorks.step1.desc',
  },
  {
    number: '02',
    titleKey: 'howItWorks.step2.title',
    descKey: 'howItWorks.step2.desc',
  },
  {
    number: '03',
    titleKey: 'howItWorks.step3.title',
    descKey: 'howItWorks.step3.desc',
  },
]

export interface HowItWorksProps {
  className?: string
}

export function HowItWorks({ className }: HowItWorksProps) {
  const { translate } = useLocale()
  return (
    <section id="how-it-works" className={`px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20 ${className ?? ''}`}>
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 mb-4">
            {translate('howItWorks.title' as any)}
          </h2>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto">
            {translate('howItWorks.subtitle' as any)}
          </p>
        </div>
        <div className="grid md:grid-cols-3 gap-8">
          {steps.map((step, idx) => (
            <article key={step.number} className="p-6 rounded-xl border border-slate-200 bg-white flex flex-col gap-4 hover:border-slate-300 hover:shadow-sm transition-colors duration-200">
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-full bg-slate-900 text-white text-sm font-bold flex items-center justify-center">
                  {step.number}
                </span>
                <h3 className="text-lg font-semibold text-slate-900">
                  {translate(step.titleKey as any)}
                </h3>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                {translate(step.descKey as any)}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
