'use client'

import { useLocale } from '@/lib/i18n-context'

export function Trust() {
  const { translate } = useLocale()
  return (
    <section id="trust" className="py-16 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-center text-center rounded-2xl border border-border-default bg-bg-primary p-8 sm:p-12">
          <div className="w-12 h-12 rounded-full bg-brand-secondary/10 flex items-center justify-center text-brand-secondary mb-6">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-text-primary tracking-tight mb-4">
            {translate('trust.title')}
          </h2>
          <p className="text-lg text-text-secondary max-w-md leading-relaxed mb-8">
            {translate('trust.subtitle')}
          </p>
          <div className="flex items-center justify-center gap-4 text-sm font-medium text-text-secondary">
            <span className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-secondary" />
              {translate('trust.approvalGuarantee')}
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}
