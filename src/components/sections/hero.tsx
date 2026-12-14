'use client'

import * as React from 'react'
import Link from 'next/link'
import { useLocale } from '@/components/i18n/locale-provider'

export interface HeroProps {
  className?: string
}

function GraphVisual() {
  return (
    <div className="relative w-full h-64 sm:h-80 lg:h-96 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center">
      <svg className="w-full h-full text-slate-300" viewBox="0 0 800 600" preserveAspectRatio="xMidYMid meet">
        <defs>
          <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="0" refY="3.5" orient="auto">
            <polygon points="0 0, 10 3.5, 0 7" fill="currentColor" />
          </marker>
        </defs>
        <line x1="400" y1="300" x2="600" y2="200" stroke="currentColor" strokeWidth="2" marker-end="url(#arrowhead)" />
        <line x1="400" y1="300" x2="200" y2="400" stroke="currentColor" strokeWidth="2" marker-end="url(#arrowhead)" />
        <line x1="400" y1="300" x2="600" y2="400" stroke="currentColor" strokeWidth="2" marker-end="url(#arrowhead)" />
        <line x1="200" y1="400" x2="200" y2="200" stroke="currentColor" strokeWidth="2" marker-end="url(#arrowhead)" />
        <circle cx="400" cy="300" r="18" fill="#0F172A" />
        <circle cx="600" cy="200" r="12" fill="#1E293B" />
        <circle cx="200" cy="400" r="12" fill="#1E293B" />
        <circle cx="600" cy="400" r="12" fill="#1E293B" />
        <circle cx="200" cy="200" r="12" fill="#1E293B" />
        <text x="400" y="280" fontFamily="Inter, sans-serif" fontSize="10" fill="#64748B" textAnchor="middle">Gene</text>
        <text x="600" y="180" fontFamily="Inter, sans-serif" fontSize="10" fill="#64748B" textAnchor="middle">Paper</text>
        <text x="200" y="380" fontFamily="Inter, sans-serif" fontSize="10" fill="#64748B" textAnchor="middle">Organism</text>
        <text x="600" y="380" fontFamily="Inter, sans-serif" fontSize="10" fill="#64748B" textAnchor="middle">Process</text>
        <text x="200" y="180" fontFamily="Inter, sans-serif" fontSize="10" fill="#64748B" textAnchor="middle">Conference</text>
      </svg>
    </div>
  )
}

export function Hero({ className }: HeroProps) {
  const { translate } = useLocale()
  return (
    <section id="hero" className={`relative px-4 sm:px-6 lg:px-8 pt-20 pb-16 sm:pb-24 lg:pb-32 ${className ?? ''}`}>
      <div className="max-w-5xl mx-auto">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          <div className="order-2 lg:order-1 space-y-6">
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-medium border border-blue-100">
              <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
              {translate('hero.trustBadge' as any)}
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900 leading-tight">
              {translate('hero.headline' as any)}
            </h1>
            <p className="text-lg sm:text-xl text-slate-600 leading-relaxed max-w-xl">
              {translate('hero.subhead' as any)}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 pt-4">
              <Link
                href="https://pilus.app"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 px-8 py-4 text-base font-semibold text-white bg-slate-900 rounded-xl hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2 transition-colors"
              >
                {translate('cta.getStarted' as any)}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                  <polyline points="15 3 12 6 9 3" />
                </svg>
              </Link>
              <a
                href="#features"
                className="flex items-center justify-center gap-2 px-8 py-4 text-base font-semibold text-slate-900 border border-slate-200 rounded-xl hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2 transition-colors"
              >
                Learn more
              </a>
            </div>
          </div>
          <div className="order-1 lg:order-2">
            <GraphVisual />
          </div>
        </div>
      </div>
    </section>
  )
}
