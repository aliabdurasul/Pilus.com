'use client'

import { useLocale } from '@/lib/i18n-context'
import type { TranslationKey } from '@/lib/i18n'

const templates = [
  {
    titleKey: 'templates.category.food.title',
    descKey: 'templates.category.food.desc',
  },
  {
    titleKey: 'templates.category.coffee.title',
    descKey: 'templates.category.coffee.desc',
  },
  {
    titleKey: 'templates.category.campaign.title',
    descKey: 'templates.category.campaign.desc',
  },
  {
    titleKey: 'templates.category.newProduct.title',
    descKey: 'templates.category.newProduct.desc',
  },
  {
    titleKey: 'templates.category.place.title',
    descKey: 'templates.category.place.desc',
  },
]

export function Templates() {
  const { translate } = useLocale()
  return (
    <section id="templates" className="bg-bg-secondary">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20 lg:py-24">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-text-primary tracking-tight mb-4">
            {translate('templates.title')}
          </h2>
          <p className="text-lg text-text-secondary max-w-2xl mx-auto leading-relaxed">
            {translate('templates.subtitle')}
          </p>
        </div>
        <div className="grid sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {templates.map((tpl) => (
            <article key={tpl.titleKey} className="p-4 rounded-xl border border-border-default bg-bg-primary">
              <div className="h-24 rounded-lg bg-bg-tertiary mb-3 flex items-center justify-center text-text-muted">
                <span className="text-xs font-medium">Önizleme</span>
              </div>
              <h3 className="text-sm font-semibold text-text-primary mb-1">
                {translate(tpl.titleKey as TranslationKey)}
              </h3>
              <p className="text-xs text-text-muted leading-relaxed">
                {translate(tpl.descKey as TranslationKey)}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
