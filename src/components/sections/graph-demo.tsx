'use client'

import * as React from 'react'
import { useLocale } from '@/components/i18n/locale-provider'

export interface GraphDemoProps {
  className?: string
}

export function GraphDemo({ className }: GraphDemoProps) {
  const { translate } = useLocale()
  return (
    <section id="graph-demo" className={`bg-slate-50 px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20 ${className ?? ''}`}>
      <div className="max-w-5xl mx-auto">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          <div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 mb-4">
              {translate('graphDemo.title' as any)}
            </h2>
            <p className="text-lg text-slate-600 leading-relaxed mb-8 max-w-lg">
              {translate('graphDemo.subtitle' as any)}
            </p>
            <a
              href="https://pilus.app"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-blue-600 border border-blue-200 rounded-lg bg-blue-50 hover:bg-blue-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 transition-colors"
            >
              {translate('graphDemo.viewDemo' as any)}
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                <polyline points="15 3 12 6 9 3" />
              </svg>
            </a>
          </div>
          <div className="relative h-80">
            <div className="absolute inset-0 bg-slate-200 rounded-2xl flex items-center justify-center overflow-hidden group">
              <svg className="w-full h-full text-slate-400/50" viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice">
                <defs>
                  <marker id="demo-arrow" markerWidth="8" markerHeight="5" refX="0" refY="2.5" orient="auto">
                    <polygon points="0 0, 8 2.5, 0 5" fill="currentColor" />
                  </marker>
                </defs>
                <line x1="300" y1="200" x2="420" y2="120" stroke="#94a3b8" strokeWidth="1.5" marker-end="url(#demo-arrow)" />
                <line x1="300" y1="200" x2="180" y2="280" stroke="#94a3b8" strokeWidth="1.5" marker-end="url(#demo-arrow)" />
                <line x1="300" y1="200" x2="420" y2="280" stroke="#94a3b8" strokeWidth="1.5" marker-end="url(#demo-arrow)" />
                <line x1="180" y1="280" x2="180" y2="120" stroke="#94a3b8" strokeWidth="1.5" marker-end="url(#demo-arrow)" />
                <circle cx="300" cy="200" r="16" fill="#0F172A" />
                <circle cx="420" cy="120" r="10" fill="#1E293B" />
                <circle cx="180" cy="280" r="10" fill="#1E293B" />
                <circle cx="420" cy="280" r="10" fill="#1E293B" />
                <circle cx="180" cy="120" r="10" fill="#1E293B" />
                <text x="300" y="180" fontFamily="Inter, sans-serif" fontSize="10" fill="#64748B" textAnchor="middle">Gene</text>
                <text x="420" y="100" fontFamily="Inter, sans-serif" fontSize="10" fill="#64748B" textAnchor="middle">Paper</text>
                <text x="180" y="260" fontFamily="Inter, sans-serif" fontSize="10" fill="#64748B" textAnchor="middle">Organism</text>
                <text x="420" y="260" fontFamily="Inter, sans-serif" fontSize="10" fill="#64748B" textAnchor="middle">Process</text>
                <text x="180" y="100" fontFamily="Inter, sans-serif" fontSize="10" fill="#64748B" textAnchor="middle">Conference</text>
              </svg>
              <div className="absolute bottom-4 left-4 right-4 bg-white/90 backdrop-blur rounded-lg p-4 shadow-sm border border-slate-200">
                <p className="text-sm text-slate-600">Interactive 2D + 3D knowledge graph — tap to focus, fly-to navigation, orbital inertia</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
