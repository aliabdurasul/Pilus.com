'use client'

import * as React from 'react'
import { useLocale } from '@/components/i18n/locale-provider'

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
]

// Add FAQ translations to the existing translations file
// These are referenced but not yet in translations.ts - will add below

export interface FAQProps {
  className?: string
}

export function FAQ({ className }: FAQProps) {
  const { translate } = useLocale()
  return (
    <section id="faq" className={`px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20 ${className ?? ''}`}>
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 mb-4">
            {translate('faq.title' as any)}
          </h2>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto">
            {translate('faq.subtitle' as any)}
          </p>
        </div>
        <div className="space-y-3">
          {faqs.map((faq, idx) => (
            <article key={idx} className="border-b border-slate-100 pb-4 last:border-0 last:pb-0">
              <button
                className="flex items-center justify-between w-full text-left group"
                aria-expanded={false}
                aria-controls={`faq-item-${idx}`}
              >
                <h3 className="text-lg font-semibold text-slate-900 flex-1">
                  {translate(faq.qKey as any)}
                </h3>
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="text-slate-400 group-hover:text-slate-600 transition-colors"
                  aria-hidden="true"
                >
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>
              <div id={`faq-item-${idx}`} hidden className="mt-3 text-sm text-slate-600 leading-relaxed">
                {translate(faq.aKey as any)}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
