'use client'

// AI Marketing Brain recommendations on the Agent screen: generate, review,
// accept (creates a proposed task) or dismiss. Nothing runs without the user.

import { useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { InfoIcon, SparklesIcon } from '@/components/dashboard/icons'

export interface RecommendationItem {
  id: string
  title: string
  objective: string
  content_type: string
  related_catalog_item_name: string | null
  target_audience: string | null
  required_media: string | null
  expected_output: string | null
  missing_info: string[]
  status: string
}

const CONTENT_TYPE_LABELS: Record<string, string> = {
  product_promotion: 'Ürün tanıtımı',
  weekly_campaign: 'Haftalık kampanya',
  discount_announcement: 'İndirim duyurusu',
  seasonal_content: 'Sezonluk içerik',
  instagram_post: 'Instagram gönderisi',
  photo_to_ad: 'Fotoğrafı reklama dönüştürme',
  brand_content: 'Marka kimliği içeriği',
}

export function RecommendationsSection({
  items,
  loading,
  generating,
  error,
  acceptedIds,
  onGenerate,
  onAccept,
  onDismiss,
}: {
  items: RecommendationItem[]
  loading: boolean
  generating: boolean
  error: string | null
  acceptedIds: string[]
  onGenerate: () => void
  onAccept: (item: RecommendationItem) => void
  onDismiss: (item: RecommendationItem) => void
}) {
  const [dismissedIds, setDismissedIds] = useState<string[]>([])
  const visible = items.filter((item) => item.status === 'new' && !dismissedIds.includes(item.id))

  return (
    <section aria-labelledby="recommendations-title" className="mt-8">
      <div className="flex items-center justify-between gap-3">
        <h2 id="recommendations-title" className="text-lg font-bold text-text-primary">
          AI Önerileri
        </h2>
        <Button variant="secondary" size="sm" loading={generating} onClick={onGenerate}>
          <SparklesIcon size={15} />
          Öneri Üret
        </Button>
      </div>

      {error && (
        <p className="mt-3 flex items-start gap-2 text-xs text-color-error-strong" role="alert">
          <InfoIcon size={14} className="mt-0.5 shrink-0" />
          {error}
        </p>
      )}

      {loading ? (
        <div className="mt-4 space-y-3">
          {[0, 1].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl border border-border bg-surface" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="mt-4 flex flex-col items-center rounded-2xl border border-dashed border-border bg-surface px-5 py-8 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-soft text-brand-primary">
            <SparklesIcon size={20} />
          </div>
          <p className="mt-3 text-sm font-medium text-text-primary">
            İşletmeniz için bugün yapılacakları PILUS önersin
          </p>
          <p className="mt-1 max-w-xs text-xs text-text-secondary">
            Ürünleriniz, kampanyalarınız ve marka tonunuza göre görev hazırlar; kararı size bırakır.
          </p>
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {visible.map((item) => {
            const accepted = acceptedIds.includes(item.id)
            return (
              <li key={item.id} className="rounded-2xl border border-border bg-surface p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-soft px-2.5 py-0.5 text-xs font-semibold text-brand-primary">
                    {CONTENT_TYPE_LABELS[item.content_type] ?? item.content_type}
                  </span>
                  {item.related_catalog_item_name && (
                    <span className="rounded-full border border-border px-2.5 py-0.5 text-xs text-text-secondary">
                      {item.related_catalog_item_name}
                    </span>
                  )}
                </div>
                <h3 className="mt-2 text-base font-bold text-text-primary">{item.title}</h3>
                <p className="mt-1 text-sm text-text-secondary">{item.objective}</p>

                <dl className="mt-3 grid gap-2 text-xs text-text-secondary sm:grid-cols-2">
                  {item.target_audience && (
                    <div>
                      <dt className="font-semibold text-text-muted">Hedef kitle</dt>
                      <dd>{item.target_audience}</dd>
                    </div>
                  )}
                  {item.required_media && (
                    <div>
                      <dt className="font-semibold text-text-muted">Gerekli medya</dt>
                      <dd>{item.required_media}</dd>
                    </div>
                  )}
                  {item.expected_output && (
                    <div>
                      <dt className="font-semibold text-text-muted">Beklenen çıktı</dt>
                      <dd>{item.expected_output}</dd>
                    </div>
                  )}
                </dl>

                {item.missing_info.length > 0 && (
                  <ul className="mt-3 space-y-1 rounded-xl bg-bg-primary p-3">
                    {item.missing_info.map((info) => (
                      <li key={info} className="flex items-start gap-2 text-xs text-text-secondary">
                        <InfoIcon size={13} className="mt-0.5 shrink-0 text-color-warning" />
                        {info}
                      </li>
                    ))}
                  </ul>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {accepted ? (
                    <>
                      <span className="text-sm font-medium text-color-success">Görev oluşturuldu</span>
                      <Link
                        href="/dashboard/tasks"
                        className="text-sm font-semibold text-brand-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded"
                      >
                        Görevler ekranından onayla →
                      </Link>
                    </>
                  ) : (
                    <>
                      <Button variant="primary" size="sm" onClick={() => onAccept(item)}>
                        Görev Oluştur
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setDismissedIds((prev) => [...prev, item.id])
                          onDismiss(item)
                        }}
                      >
                        Yoksay
                      </Button>
                    </>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
