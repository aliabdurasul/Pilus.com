'use client'

import * as React from 'react'
import { useLocale } from '@/components/i18n/locale-provider'

export interface PrePrintProps {
  className?: string
}

export function PrePrint({ className }: PrePrintProps) {
  const { translate } = useLocale()
  return (
    <section id="pre-print" className={`px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20 ${className ?? ''}`}>
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-100 mb-4">
            <span className="w-2 h-2 rounded-full bg-blue-600" />
            {translate('prePrint.badge' as any)}
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 mb-4">
            {translate('prePrint.title' as any)}
          </h2>
          <p className="text-lg text-slate-600 leading-relaxed max-w-xl mx-auto">
            {translate('prePrint.subtitle' as any)}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-8 shadow-sm">
          <a
            href="https://pilus.app/pre-print"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-blue-600 border border-blue-200 rounded-lg bg-blue-50 hover:bg-blue-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 transition-colors"
          >
            {translate('prePrint.readLink' as any)}
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
              <polyline points="15 3 12 6 9 3" />
            </svg>
          </a>
        </div>
      </div>
    </section>
  )
}
