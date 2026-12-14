'use client'

import { useLocale } from '@/lib/i18n-context'
import type { TranslationKey } from '@/lib/i18n'

const steps = [
  {
    number: '1',
    titleKey: 'howItWorks.step1.title',
    descKey: 'howItWorks.step1.desc',
  },
  {
    number: '2',
    titleKey: 'howItWorks.step2.title',
    descKey: 'howItWorks.step2.desc',
  },
  {
    number: '3',
    titleKey: 'howItWorks.step3.title',
    descKey: 'howItWorks.step3.desc',
  },
]

export function HowItWorks() {
  const { translate } = useLocale()
  return (
    <section id="how-it-works" className="bg-bg-secondary">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-text-primary tracking-tight mb-4">
            {translate('howItWorks.title')}
          </h2>
          <p className="text-lg text-text-secondary max-w-2xl mx-auto leading-relaxed">
            {translate('howItWorks.subtitle')}
          </p>
        </div>
        <div className="grid md:grid-cols-3 gap-8">
          {steps.map((step) => (
            <div key={step.number} className="p-6 rounded-xl border border-border-default bg-bg-primary">
              <div className="flex items-center gap-3 mb-4">
                <span className="w-8 h-8 rounded-full bg-brand-primary text-white text-sm font-bold flex items-center justify-center">
                  {step.number}
                </span>
                <h3 className="text-lg font-semibold text-text-primary">
                  {translate(step.titleKey as TranslationKey)}
                </h3>
              </div>
              <p className="text-sm text-text-secondary leading-relaxed">
                {translate(step.descKey as TranslationKey)}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
