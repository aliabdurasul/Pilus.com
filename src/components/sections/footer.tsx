'use client'

import * as React from 'react'
import { useLocale } from '@/components/i18n/locale-provider'

const footerLinks = {
  product: ['nav.features', 'nav.useCases', 'nav.prePrint', 'nav.howItWorks', 'nav.faq'],
  company: ['About', 'Blog', 'Careers', 'Contact'],
  legal: ['Privacy', 'Terms', 'Cookie Policy'],
  social: ['GitHub', 'Twitter', 'LinkedIn'],
}

export interface FooterProps {
  className?: string
}

export function Footer({ className }: FooterProps) {
  const { locale, translate } = useLocale()
  return (
    <footer className={`border-t border-slate-200 bg-slate-900 text-slate-300 px-4 sm:px-6 lg:px-8 py-12 ${className ?? ''}`}>
      <div className="max-w-5xl mx-auto">
        <div className="grid md:grid-cols-4 gap-8 mb-12">
          <div>
            <h3 className="text-white font-semibold text-sm uppercase tracking-wider mb-6">
              {translate('footer.product' as any)}
            </h3>
            <ul className="space-y-3 text-sm">
              {footerLinks.product.map((key, i) => (
                <li key={i}>
                  <a
                    href={`#${key.replace('nav.', '')}`}
                    className="hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
                  >
                    {translate(key as any)}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-white font-semibold text-sm uppercase tracking-wider mb-6">
              {translate('footer.company' as any)}
            </h3>
            <ul className="space-y-3 text-sm">
              {footerLinks.company.map((link, i) => (
                <li key={i}>
                  <a
                    href="#"
                    className="hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
                  >
                    {link}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-white font-semibold text-sm uppercase tracking-wider mb-6">
              {translate('footer.legal' as any)}
            </h3>
            <ul className="space-y-3 text-sm">
              {footerLinks.legal.map((link, i) => (
                <li key={i}>
                  <a
                    href="#"
                    className="hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
                  >
                    {link}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-white font-semibold text-sm uppercase tracking-wider mb-6">
              {translate('footer.social' as any)}
            </h3>
            <ul className="space-y-3 text-sm">
              {footerLinks.social.map((link, i) => (
                <li key={i}>
                  <a
                    href="#"
                    className="hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
                  >
                    {link}
                  </a>
                </li>
              ))}
              <li className="mt-4 flex items-center gap-2 text-xs">
                <span className="w-2 h-2 rounded-full bg-slate-600" />
                <span>{locale === 'en' ? 'EN' : 'TR'}</span>
              </li>
            </ul>
          </div>
        </div>
        <div className="pt-8 border-t border-slate-800 flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-slate-500">
          <p>{translate('footer.copyright' as any)}</p>
          <div className="flex gap-4">
            <a
              href="https://github.com/aliabdurasul/Pilus.com"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors focus-visible:outline-none focus-visible:underline"
            >
              GitHub
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
