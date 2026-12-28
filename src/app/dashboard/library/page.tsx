'use client'

// Content Library: the user's generated assets — image creatives (signed
// preview + download) and text content (copy). Real data from
// generated_assets; nothing is faked.

import { useCallback, useEffect, useState } from 'react'
import { DashboardHeader } from '@/components/dashboard/dashboard-header'
import { Button } from '@/components/ui/button'
import { ImagesIcon } from '@/components/dashboard/icons'

interface LibraryAsset {
  id: string
  asset_type: 'text' | 'image'
  content: string | null
  previewUrl: string | null
  mime_type: string | null
  meta: { format?: string; campaignTitle?: string; priceText?: string; brandName?: string } | null
  is_approved: boolean
  created_at: string
}

export default function LibraryPage() {
  const [assets, setAssets] = useState<LibraryAsset[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const load = useCallback(async () => {
    const res = await fetch('/api/ai/assets?limit=60')
    if (res.ok) {
      const body = await res.json().catch(() => null)
      setAssets(Array.isArray(body?.assets) ? body.assets : [])
    } else {
      setError('İçerikler yüklenemedi. Lütfen tekrar deneyin.')
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const handleCopy = async (asset: LibraryAsset) => {
    if (!asset.content) return
    try {
      await navigator.clipboard.writeText(asset.content)
      setCopiedId(asset.id)
      setTimeout(() => setCopiedId((c) => (c === asset.id ? null : c)), 2000)
    } catch {
      // Clipboard unavailable — content remains visible.
    }
  }

  return (
    <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mx-auto max-w-4xl">
        <DashboardHeader
          title="İçerik Kütüphanesi"
          description="PILUS&apos;un sizin için ürettiği metinler ve reklam görselleri."
        />

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-64 animate-pulse rounded-2xl border border-border bg-surface" />
            ))}
          </div>
        ) : error ? (
          <p className="rounded-2xl border border-border bg-surface p-5 text-sm text-color-error-strong" role="alert">
            {error}
          </p>
        ) : assets.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-surface px-5 py-10 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-soft text-brand-primary">
              <ImagesIcon size={20} />
            </div>
            <p className="mt-3 text-sm font-medium text-text-primary">Henüz içerik yok</p>
            <p className="mt-1 max-w-xs text-xs text-text-secondary">
              AI Workspace&apos;ten ürettiğiniz metinler ve reklam görselleri burada birikir.
            </p>
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {assets.map((asset) => (
              <li key={asset.id} className="flex flex-col overflow-hidden rounded-2xl border border-border bg-surface">
                {asset.asset_type === 'image' && asset.previewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- kısa ömürlü signed URL
                  <img src={asset.previewUrl} alt={asset.meta?.campaignTitle ?? 'Reklam görseli'} className="aspect-square w-full object-cover" />
                ) : (
                  <div className="flex max-h-40 items-center overflow-hidden bg-bg-primary p-4">
                    <p className="line-clamp-5 whitespace-pre-wrap text-sm text-text-primary">{asset.content}</p>
                  </div>
                )}
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-soft px-2.5 py-0.5 text-xs font-semibold text-brand-primary">
                      {asset.asset_type === 'image' ? 'Reklam Görseli' : 'Metin'}
                    </span>
                    {asset.is_approved && (
                      <span className="rounded-full border border-color-success px-2 py-0.5 text-xs text-color-success">Onaylı</span>
                    )}
                    <span className="ml-auto text-[11px] text-text-muted">
                      {new Date(asset.created_at).toLocaleDateString('tr-TR')}
                    </span>
                  </div>
                  {asset.meta?.campaignTitle && (
                    <p className="mt-2 truncate text-sm font-semibold text-text-primary">{asset.meta.campaignTitle}</p>
                  )}
                  <div className="mt-auto pt-3">
                    {asset.asset_type === 'text' && asset.content ? (
                      <Button variant="secondary" size="sm" onClick={() => void handleCopy(asset)}>
                        {copiedId === asset.id ? 'Kopyalandı' : 'Kopyala'}
                      </Button>
                    ) : asset.previewUrl ? (
                      <a
                        href={asset.previewUrl}
                        download
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex h-9 items-center rounded-lg border border-border bg-surface px-3 text-sm font-medium text-text-secondary transition-colors hover:border-brand-primary/40 hover:text-text-primary"
                      >
                        İndir
                      </a>
                    ) : null}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  )
}
