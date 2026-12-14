'use client'

import * as React from 'react'
import { useLocale } from '@/lib/i18n-context'
import type { TranslationKey } from '@/lib/i18n'

const faqs = [
  {
    qKey: 'faq.q1',
    aKey: 'faq.a1',
  },
  {
    qKey: 'faq.q2',
    aKey: 'faq.a2',
  },
  {
    qKey: 'faq.q3',
    aKey: 'faq.a3',
  },
  {
    qKey: 'faq.q4',
    aKey: 'faq.a4',
  },
  {
    qKey: 'faq.q5',
    aKey: 'faq.a5',
  },
  {
    qKey: 'faq.q6',
    aKey: 'faq.a6',
  },
]

export function FAQ() {
  const { translate } = useLocale()
  const [openId, setOpenId] = React.useState<string | null>(null)

  return (
    <section id="faq" className="bg-bg-secondary py-16 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-text-primary tracking-tight mb-4">
            {translate('faq.title')}
          </h2>
          <p className="text-lg text-text-secondary max-w-xl mx-auto leading-relaxed">
            {translate('faq.subtitle')}
          </p>
        </div>
        <div className="space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = openId === faq.qKey
            return (
              <article key={faq.qKey} className="rounded-xl border border-border-default bg-bg-primary">
                <button
                  onClick={() => setOpenId(openId === faq.qKey ? null : faq.qKey)}
                  className="flex items-center justify-between w-full px-6 py-4 text-left text-lg font-semibold text-text-primary hover:bg-bg-tertiary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
                  aria-expanded={isOpen}
                  aria-controls={`faq-${idx}`}
                >
                  {translate(faq.qKey as TranslationKey)}
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={`text-text-secondary transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  >
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </button>
                <div
                  id={`faq-${idx}`}
                  hidden={!isOpen}
                  className="px-6 pb-4 text-sm text-text-secondary leading-relaxed border-t border-border-default/50"
                >
                  {translate(faq.aKey as TranslationKey)}
                </div>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
