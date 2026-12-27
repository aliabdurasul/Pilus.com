'use client'

// Business Intelligence summary card for the Agent screen: what PILUS knows
// about the business, what is missing, and a link to complete the profile.

import Link from 'next/link'
import { InfoIcon } from '@/components/dashboard/icons'

export interface BusinessSummaryData {
  workspaceName: string
  sector: string | null
  brandVoice: string | null
  catalogCount: number
  mediaCount: number
  missingInfo: string[]
}

export function BusinessSummaryCard({
  data,
  loading,
}: {
  data: BusinessSummaryData | null
  loading: boolean
}) {
  if (loading) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-5" aria-label="İşletme özeti yükleniyor">
        <div className="h-4 w-40 animate-pulse rounded bg-bg-secondary" />
        <div className="mt-3 space-y-2">
          <div className="h-3 w-full animate-pulse rounded bg-bg-secondary" />
          <div className="h-3 w-2/3 animate-pulse rounded bg-bg-secondary" />
        </div>
      </div>
    )
  }
  if (!data) return null

  const completeness = data.missingInfo.length === 0 ? 'Tamam' : `${data.missingInfo.length} eksik`

  return (
    <section aria-labelledby="business-summary-title" className="rounded-2xl border border-border bg-surface p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="business-summary-title" className="text-sm font-semibold uppercase tracking-wider text-text-muted">
            İşletme Özeti
          </h2>
          <p className="mt-1 truncate text-base font-bold text-text-primary">{data.workspaceName}</p>
          <p className="text-sm text-text-secondary">
            {[data.sector, data.brandVoice ? `Ton: ${data.brandVoice}` : null].filter(Boolean).join(' · ') || 'Sektör bilgisi girilmedi'}
          </p>
        </div>
        <span
          className={
            data.missingInfo.length === 0
              ? 'shrink-0 rounded-full border border-color-success bg-color-success/10 px-2.5 py-1 text-xs font-semibold text-color-success'
              : 'shrink-0 rounded-full border border-color-warning bg-color-warning/10 px-2.5 py-1 text-xs font-semibold text-color-warning'
          }
        >
          {completeness}
        </span>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-xl bg-bg-primary p-3">
          <dt className="text-xs text-text-muted">Ürün/Hizmet</dt>
          <dd className="text-lg font-bold text-text-primary">{data.catalogCount}</dd>
        </div>
        <div className="rounded-xl bg-bg-primary p-3">
          <dt className="text-xs text-text-muted">Medya</dt>
          <dd className="text-lg font-bold text-text-primary">{data.mediaCount}</dd>
        </div>
        <div className="rounded-xl bg-bg-primary p-3 max-sm:col-span-2 sm:col-span-1">
          <dt className="text-xs text-text-muted">Eksik bilgi</dt>
          <dd className="text-lg font-bold text-text-primary">{data.missingInfo.length}</dd>
        </div>
      </dl>

      {data.missingInfo.length > 0 && (
        <ul className="mt-4 space-y-1.5">
          {data.missingInfo.slice(0, 4).map((info) => (
            <li key={info} className="flex items-start gap-2 text-xs text-text-secondary">
              <InfoIcon size={13} className="mt-0.5 shrink-0 text-color-warning" />
              {info}
            </li>
          ))}
        </ul>
      )}

      <Link
        href="/dashboard/workspace"
        className="mt-4 inline-flex h-9 items-center rounded-lg border border-border px-3 text-sm font-medium text-text-secondary transition-colors hover:border-brand-primary/40 hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
      >
        {data.missingInfo.length > 0 ? 'Eksik bilgileri tamamla' : 'İşletme bilgilerini yönet'}
      </Link>
    </section>
  )
}
