'use client'

import Link from 'next/link'
import { useLocale } from '@/lib/i18n-context'

export function Pricing() {
  const { translate } = useLocale()
  return (
    <section id="pricing" className="py-16 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-center text-center rounded-2xl border border-border-default bg-bg-primary p-8 sm:p-12">
          <h2 className="text-3xl sm:text-4xl font-bold text-text-primary tracking-tight mb-4">
            Pilot sırasında ücretsiz
          </h2>
          <p className="text-lg text-text-secondary max-w-xl leading-relaxed mb-8">
            PILUS&rsquo;u pilot işletmelerimizle birlikte geliştiriyoruz. Pilot sürecinde içerik oluşturma ve yayınlamayı ücretsiz deneyebilirsiniz.
          </p>
          <Link
            href="/register"
            className="px-8 py-4 text-base font-semibold text-white bg-brand-primary rounded-xl hover:bg-brand-primary-hover active:bg-brand-primary-active transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2"
          >
            Pilot&rsquo;a katıl
          </Link>
        </div>
      </div>
    </section>
  )
}
