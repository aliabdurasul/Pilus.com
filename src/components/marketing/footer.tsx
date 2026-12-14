'use client'

import Link from 'next/link'
import { useLocale } from '@/lib/i18n-context'
import type { TranslationKey } from '@/lib/i18n'

const footerLinks = [
  { groupKey: 'footer.product', links: ['nav.howItWorks', 'nav.features', 'nav.templates', 'nav.faq'] },
  { groupKey: 'footer.company', links: ['About', 'Blog', 'Careers', 'Contact'] },
  { groupKey: 'footer.legal', links: ['Privacy', 'Terms', 'Cookie Policy'] },
]

export function Footer() {
  const { translate } = useLocale()
  return (
    <footer className="border-t border-border-default bg-bg-secondary py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid sm:grid-cols-4 gap-8 mb-12">
          {footerLinks.map((group) => (
            <div key={group.groupKey}>
              <h3 className="text-sm font-semibold text-text-secondary uppercase tracking-wider mb-6">
                {translate(group.groupKey as TranslationKey)}
              </h3>
              <ul className="space-y-3 text-sm">
                {group.links.map((link, i) => (
                  <li key={i}>
                    <a
                      href={link.startsWith('nav') ? `#${link.replace('nav.', '')}` : '#'}
                      className="text-text-muted hover:text-text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
                    >
                      {translate(link as TranslationKey)}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div>
            <h3 className="text-sm font-semibold text-text-secondary uppercase tracking-wider mb-6">
              {translate('footer.company')}
            </h3>
            <ul className="space-y-3 text-sm">
              {['About', 'Blog', 'Careers', 'Contact'].map((link, i) => (
                <li key={i}>
                  <a
                    href="#"
                    className="text-text-muted hover:text-text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
                  >
                    {link}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="pt-8 border-t border-border-default flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-text-muted">
          <p>{translate('footer.copyright' as TranslationKey)}</p>
          <div className="flex gap-4">
            <a
              href="#"
              className="hover:text-text-primary transition-colors focus-visible:underline"
            >
              GitHub
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
