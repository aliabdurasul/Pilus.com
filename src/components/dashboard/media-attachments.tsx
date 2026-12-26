'use client'

// Presentation components for media attachments in the Agent composer:
// upload tiles (preview, progress, error, retry, remove) and the recent
// media library strip (view, delete, re-attach).

import { ImagePlusIcon, InfoIcon } from './icons'

export interface ComposerAttachment {
  key: string
  name: string
  size: number
  mediaType: 'image' | 'video'
  status: 'uploading' | 'uploaded' | 'failed'
  progress: number
  previewUrl: string
  error?: string
  mediaId?: string
  file?: File
}

export interface LibraryItem {
  id: string
  original_filename: string
  media_type: 'image' | 'video'
  file_size: number
  previewUrl: string | null
}

function formatSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

function MediaThumb({
  src,
  mediaType,
  alt,
}: {
  src: string
  mediaType: 'image' | 'video'
  alt: string
}) {
  if (mediaType === 'video') {
    return (
      <video
        src={src}
        muted
        playsInline
        preload="metadata"
        className="h-full w-full rounded-lg object-cover"
        aria-label={alt}
      />
    )
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- blob: and short-lived signed URLs
    <img
      src={src}
      alt={alt}
      className="h-full w-full rounded-lg object-cover"
    />
  )
}

export function MediaAttachmentList({
  attachments,
  onRetry,
  onRemove,
}: {
  attachments: ComposerAttachment[]
  onRetry: (attachment: ComposerAttachment) => void
  onRemove: (attachment: ComposerAttachment) => void
}) {
  if (attachments.length === 0) return null

  return (
    <ul className="flex flex-wrap gap-3 px-5 py-4" aria-label="Eklenen medya dosyaları">
      {attachments.map((attachment) => (
        <li
          key={attachment.key}
          className="w-40 rounded-xl border border-border bg-bg-primary p-2"
        >
          <div className="relative h-20 w-full overflow-hidden rounded-lg bg-bg-secondary">
            <MediaThumb src={attachment.previewUrl} mediaType={attachment.mediaType} alt={attachment.name} />
            <span className="absolute bottom-1 right-1 rounded-md bg-bg-inverse/70 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-text-inverse">
              {attachment.mediaType === 'image' ? 'Görsel' : 'Video'}
            </span>
          </div>

          <p className="mt-1.5 truncate text-xs font-medium text-text-primary" title={attachment.name}>
            {attachment.name}
          </p>
          <p className="text-[11px] text-text-muted">{formatSize(attachment.size)}</p>

          {attachment.status === 'uploading' && (
            <div
              className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-bg-tertiary"
              role="progressbar"
              aria-valuenow={Math.round(attachment.progress)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`${attachment.name} yükleniyor`}
            >
              <div
                className="h-full rounded-full bg-brand-primary transition-all"
                style={{ width: `${Math.max(4, Math.round(attachment.progress))}%` }}
              />
            </div>
          )}
          {attachment.status === 'uploading' && (
            <p className="mt-1 text-[11px] text-text-secondary">
              Yükleniyor… %{Math.round(attachment.progress)}
            </p>
          )}

          {attachment.status === 'failed' && attachment.error && (
            <p className="mt-1 flex items-start gap-1 text-[11px] leading-snug text-color-error-strong">
              <InfoIcon size={12} className="mt-0.5 shrink-0" />
              {attachment.error}
            </p>
          )}

          <div className="mt-1.5 flex items-center justify-between gap-1">
            {attachment.status === 'failed' && attachment.file ? (
              <button
                type="button"
                onClick={() => onRetry(attachment)}
                className="rounded-md px-1.5 py-1 text-[11px] font-semibold text-brand-primary hover:bg-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              >
                Yeniden dene
              </button>
            ) : (
              <span className="px-1.5 py-1 text-[11px] text-text-muted">
                {attachment.status === 'uploaded' ? 'Yüklendi' : ''}
              </span>
            )}
            <button
              type="button"
              onClick={() => onRemove(attachment)}
              className="rounded-md px-1.5 py-1 text-[11px] font-medium text-text-secondary hover:bg-bg-secondary hover:text-color-error-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              aria-label={`${attachment.name} dosyasını kaldır`}
            >
              Kaldır
            </button>
          </div>
        </li>
      ))}
    </ul>
  )
}

export function MediaLibraryStrip({
  items,
  loading,
  deletingIds,
  onAttach,
  onDelete,
}: {
  items: LibraryItem[]
  loading: boolean
  deletingIds: string[]
  onAttach: (item: LibraryItem) => void
  onDelete: (item: LibraryItem) => void
}) {
  if (loading) {
    return (
      <div className="flex gap-2" aria-label="Medya kütüphanesi yükleniyor">
        {[0, 1, 2, 3].map((index) => (
          <div key={index} className="h-12 w-12 animate-pulse rounded-lg bg-bg-secondary" />
        ))}
      </div>
    )
  }
  if (items.length === 0) return null

  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Son yüklenen medyalar">
      {items.map((item) => (
        <div key={item.id} className="group relative">
          <button
            type="button"
            onClick={() => onAttach(item)}
            title={`${item.original_filename} — mesaja ekle`}
            className="block h-12 w-12 overflow-hidden rounded-lg border border-border bg-bg-secondary transition-colors hover:border-brand-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            {item.previewUrl ? (
              <MediaThumb src={item.previewUrl} mediaType={item.media_type} alt={item.original_filename} />
            ) : (
              <span className="flex h-full w-full items-center justify-center text-text-muted">
                <ImagePlusIcon size={16} />
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => onDelete(item)}
            disabled={deletingIds.includes(item.id)}
            title={`${item.original_filename} — kalıcı olarak sil`}
            aria-label={`${item.original_filename} dosyasını sil`}
            className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full border border-border bg-surface text-xs font-bold text-text-secondary transition-colors hover:border-color-error hover:text-color-error-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:opacity-50"
          >
            ×
          </button>
        </div>
      ))}
    </div>
  )
}
