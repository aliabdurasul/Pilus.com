'use client'

// SERVER-CLIENT Agent workspace: a fixed-height vertical layout for the Agent
// screen — scrollable top area (header + AI recommendations + request/result
// history) and a sticky bottom composer. Only the top area scrolls; the
// composer stays reachable on desktop and mobile (dvh + tab-bar offsets).
//
// Media upload logic is unchanged (Phase 2.5): direct-to-storage XHR with
// progress + server-validated registration. Text generation posts real
// generation jobs; Reklam Görseli mode runs the image creative pipeline
// (analyze/edit via provider adapter + programmatic Turkish overlay) —
// results are never faked, and loading is a single honest aggregate.

import * as React from 'react'
import { Button } from '@/components/ui/button'
import { env } from '@/lib/env'
import { supabase } from '@/lib/supabase/client'
import {
  buildStoragePath,
  detectMediaTypeFromBytes,
  MEDIA_ACCEPT,
  MEDIA_BUCKET,
  MEDIA_ERRORS,
  validateMediaFile,
  type DetectedMedia,
  type MediaRecord,
} from '@/lib/media'
import { MediaAttachmentList, MediaLibraryStrip, type ComposerAttachment, type LibraryItem } from '@/components/dashboard/media-attachments'
import { CopyIcon, ImagePlusIcon, InfoIcon, SendIcon } from '@/components/dashboard/icons'

const EXAMPLE_REQUESTS = [
  'Yeni ürünüm için Instagram gönderisi hazırla.',
  'Bu fotoğraf için açıklama yaz.',
  'Hafta sonu kampanyamı duyur.',
]

const MAX_ATTACHMENTS = 10
const LIBRARY_SIZE = 8

function mapStorageError(status: number): string {
  if (status === 401 || status === 403) return 'Depoya erişim reddedildi. Sayfayı yenileyip tekrar deneyin.'
  if (status === 413) return 'Dosya boyutu depo sınırını aşıyor.'
  if (status === 400) return 'Dosya depoya kabul edilmedi. Lütfen dosyayı kontrol edin.'
  return MEDIA_ERRORS.uploadFailed
}

/** One request + its result, grouped as a conversation entry (newest first). */
interface ThreadEntry {
  key: string
  prompt: string
  productLabel: string | null
  catalogItemId: string | null
  kind: 'text' | 'image'
  status: 'pending' | 'completed' | 'failed'
  content?: string
  imageUrl?: string
  model?: string
  error?: string
  startedAt: number
}

export function AgentWorkspace({ children }: { children?: React.ReactNode }) {
  const [value, setValue] = React.useState('')
  const [attachments, setAttachments] = React.useState<ComposerAttachment[]>([])
  const [library, setLibrary] = React.useState<LibraryItem[]>([])
  const [libraryLoading, setLibraryLoading] = React.useState(true)
  const [deletingIds, setDeletingIds] = React.useState<string[]>([])
  const [workspaceId, setWorkspaceId] = React.useState<string | null>(null)
  const [workspaceChecked, setWorkspaceChecked] = React.useState(false)
  const [notice, setNotice] = React.useState('')
  const [catalogItems, setCatalogItems] = React.useState<Array<{ id: string; name: string; type: string }>>([])
  const [selectedCatalogItemId, setSelectedCatalogItemId] = React.useState('')
  const [thread, setThread] = React.useState<ThreadEntry[]>([])
  const [copiedKey, setCopiedKey] = React.useState<string | null>(null)
  const [dragActive, setDragActive] = React.useState(false)

  const fileInputRef = React.useRef<HTMLInputElement>(null)
  const xhrsRef = React.useRef(new Map<string, XMLHttpRequest>())
  const scrollRef = React.useRef<HTMLDivElement>(null)

  const sending = thread.some((entry) => entry.status === 'pending')

  // Auto-scroll: when a request is added or its result arrives, bring the
  // newest entry (top of the thread) into view.
  const threadSignature = `${thread.length}:${thread.map((e) => e.status).join('|')}`
  React.useEffect(() => {
    if (thread.length === 0) return
    scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
  }, [threadSignature]) // eslint-disable-line react-hooks/exhaustive-deps -- signature is intentional

  // The one-workspace rule lets the client resolve the upload scope up front;
  // the server re-verifies ownership before registering anything.
  React.useEffect(() => {
    let mounted = true

    const init = async () => {
      const res = await fetch('/api/workspaces')
      if (!res.ok || !mounted) {
        if (mounted) {
          setWorkspaceChecked(true)
          setLibraryLoading(false)
        }
        return
      }
      const body = await res.json().catch(() => null)
      const workspaceId = body?.workspaces?.[0]?.id ?? null
      if (!mounted) return
      setWorkspaceId(workspaceId)
      setWorkspaceChecked(true)

      if (!workspaceId) {
        setLibraryLoading(false)
        return
      }

      // Catalog items for the product selector (real API, ownership-scoped).
      const catalogRes = await fetch('/api/catalog')
      if (catalogRes.ok && mounted) {
        const catalogBody = await catalogRes.json().catch(() => null)
        setCatalogItems(
          (Array.isArray(catalogBody?.items) ? catalogBody.items : [])
            .filter((item: { is_active?: boolean }) => item.is_active !== false)
            .map((item: { id: string; name: string; type: string }) => ({ id: item.id, name: item.name, type: item.type }))
        )
      }

      const mediaRes = await fetch(`/api/media?limit=${LIBRARY_SIZE}`)
      if (!mediaRes.ok || !mounted) {
        if (mounted) setLibraryLoading(false)
        return
      }
      const mediaBody = await mediaRes.json().catch(() => null)
      if (mounted) {
        setLibrary(Array.isArray(mediaBody?.media) ? mediaBody.media : [])
        setLibraryLoading(false)
      }
    }

    init()
    return () => {
      mounted = false
    }
  }, [])

  React.useEffect(() => {
    const xhrs = xhrsRef.current
    return () => {
      xhrs.forEach((xhr) => xhr.abort())
      xhrs.clear()
    }
  }, [])

  const patchAttachment = (key: string, patch: Partial<ComposerAttachment>) => {
    setAttachments((prev) => prev.map((item) => (item.key === key ? { ...item, ...patch } : item)))
  }

  const uploadOne = async (attachment: ComposerAttachment, file: File, detected: DetectedMedia) => {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session || !workspaceId) {
      patchAttachment(attachment.key, { status: 'failed', error: MEDIA_ERRORS.uploadFailed })
      return
    }

    // Fresh path per attempt so a half-finished previous try never conflicts.
    const objectId = crypto.randomUUID()
    const storagePath = buildStoragePath(session.user.id, workspaceId, detected.extension, objectId)

    patchAttachment(attachment.key, { status: 'uploading', progress: 0, error: undefined })

    const putOk = await new Promise<boolean>((resolve) => {
      const xhr = new XMLHttpRequest()
      xhrsRef.current.set(attachment.key, xhr)
      xhr.open('PUT', `${env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/${MEDIA_BUCKET}/${storagePath}`)
      xhr.setRequestHeader('Authorization', `Bearer ${session.access_token}`)
      xhr.setRequestHeader('apikey', env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
      xhr.setRequestHeader('Content-Type', detected.mimeType)
      xhr.setRequestHeader('x-upsert', 'false')

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          patchAttachment(attachment.key, { progress: (event.loaded / event.total) * 100 })
        }
      }
      xhr.onload = () => resolve(xhr.status >= 200 && xhr.status < 300)
      xhr.onerror = () => resolve(false)
      xhr.onabort = () => resolve(false)
      xhr.send(file)
    })

    xhrsRef.current.delete(attachment.key)

    if (!putOk) {
      patchAttachment(attachment.key, { status: 'failed', progress: 0, error: MEDIA_ERRORS.uploadFailed })
      return
    }

    // Register metadata server-side; the server re-validates the real bytes.
    const res = await fetch('/api/media', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        storagePath,
        originalFilename: attachment.name,
        fileSize: file.size,
        mimeType: detected.mimeType,
      }),
    })
    const body = await res.json().catch(() => null)

    if (!res.ok) {
      // Best-effort cleanup so failed registrations don't leave storage orphans.
      const { data: { session: cleanupSession } } = await supabase.auth.getSession()
      if (cleanupSession) {
        void fetch(
          `${env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/${MEDIA_BUCKET}/${storagePath}`,
          {
            method: 'DELETE',
            headers: {
              Authorization: `Bearer ${cleanupSession.access_token}`,
              apikey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
            },
          }
        ).catch(() => undefined)
      }
      patchAttachment(attachment.key, {
        status: 'failed',
        progress: 0,
        error: body?.error ?? MEDIA_ERRORS.uploadFailed,
      })
      return
    }

    const media = body.media as MediaRecord
    patchAttachment(attachment.key, { status: 'uploaded', progress: 100, mediaId: media.id })
    setLibrary((prev) =>
      [{ ...media, previewUrl: attachment.previewUrl }, ...prev].slice(0, LIBRARY_SIZE)
    )
  }

  const pickFiles = async (fileList: FileList | null) => {
    setNotice('')
    if (!fileList || fileList.length === 0) return

    const room = MAX_ATTACHMENTS - attachments.length
    const files = Array.from(fileList).slice(0, Math.max(0, room))
    if (files.length < fileList.length) {
      setNotice(`Bir mesaja en fazla ${MAX_ATTACHMENTS} dosya ekleyebilirsiniz.`)
    }
    if (files.length === 0) return
    if (fileInputRef.current) fileInputRef.current.value = ''

    for (const file of files) {
      const detected = detectMediaTypeFromBytes(new Uint8Array(await file.slice(0, 32).arrayBuffer()))
      const validation = validateMediaFile(file.size, detected)

      const attachment: ComposerAttachment = {
        key: crypto.randomUUID(),
        name: file.name,
        size: file.size,
        mediaType: detected?.mediaType ?? 'image',
        status: 'failed',
        progress: 0,
        previewUrl: URL.createObjectURL(file),
        error: validation.ok ? undefined : validation.error,
        file: validation.ok ? file : undefined,
      }
      setAttachments((prev) => [...prev, attachment])

      if (validation.ok && detected) {
        await uploadOne(attachment, file, detected)
      }
    }
  }

  const handleRetry = (attachment: ComposerAttachment) => {
    if (!attachment.file) return
    // Re-sniff on retry: the File bytes are still available client-side.
    void (async () => {
      const buffer = await attachment.file!.slice(0, 32).arrayBuffer()
      const retryDetected = detectMediaTypeFromBytes(new Uint8Array(buffer))
      if (!retryDetected) return
      patchAttachment(attachment.key, { error: undefined, status: 'uploading', progress: 0 })
      await uploadOne(attachment, attachment.file!, retryDetected)
    })()
  }

  const handleRemove = async (attachment: ComposerAttachment) => {
    const xhr = xhrsRef.current.get(attachment.key)
    if (xhr) {
      xhr.abort()
      xhrsRef.current.delete(attachment.key)
    }
    URL.revokeObjectURL(attachment.previewUrl)

    if (attachment.mediaId) {
      const res = await fetch(`/api/media/${attachment.mediaId}`, { method: 'DELETE' })
      if (!res.ok) {
        const body = await res.json().catch(() => null)
        patchAttachment(attachment.key, { status: 'failed', error: body?.error ?? MEDIA_ERRORS.uploadFailed })
        return
      }
      setLibrary((prev) => prev.filter((item) => item.id !== attachment.mediaId))
    }
    setAttachments((prev) => prev.filter((item) => item.key !== attachment.key))
  }

  const handleLibraryDelete = async (item: LibraryItem) => {
    setDeletingIds((prev) => [...prev, item.id])
    const res = await fetch(`/api/media/${item.id}`, { method: 'DELETE' })
    setDeletingIds((prev) => prev.filter((id) => id !== item.id))

    if (!res.ok) {
      const body = await res.json().catch(() => null)
      setNotice(body?.error ?? MEDIA_ERRORS.uploadFailed)
      return
    }
    setLibrary((prev) => prev.filter((libraryItem) => libraryItem.id !== item.id))
    setAttachments((prev) =>
      prev.filter((attachment) => attachment.mediaId !== item.id)
    )
  }

  const handleLibraryAttach = (item: LibraryItem) => {
    setNotice('')
    if (attachments.length >= MAX_ATTACHMENTS) {
      setNotice(`Bir mesaja en fazla ${MAX_ATTACHMENTS} dosya ekleyebilirsiniz.`)
      return
    }
    if (!item.previewUrl) return
    setAttachments((prev) => [
      ...prev,
      {
        key: crypto.randomUUID(),
        name: item.original_filename,
        size: item.file_size,
        mediaType: item.media_type,
        status: 'uploaded',
        progress: 100,
        previewUrl: item.previewUrl!,
        mediaId: item.id,
      },
    ])
  }

  const productLabel = React.useMemo(() => {
    const item = catalogItems.find((c) => c.id === selectedCatalogItemId)
    return item ? item.name : null
  }, [catalogItems, selectedCatalogItemId])

  // ---------------------------------------------------------------------------
  // Send: creates a thread entry; the inline API returns the final result.
  // Duplicate submissions are blocked by the `sending` state.
  // ---------------------------------------------------------------------------
  const sendPrompt = async (prompt: string, catalogItemId: string | null) => {
    const entryKey = crypto.randomUUID()
    const label = catalogItems.find((c) => c.id === catalogItemId)?.name ?? null

    setThread((prev) => [
      {
        key: entryKey,
        prompt,
        productLabel: label,
        catalogItemId,
        kind: 'text',
        status: 'pending',
        startedAt: Date.now(),
      },
      ...prev,
    ])

    try {
      const res = await fetch('/api/ai/generations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          clientRequestId: crypto.randomUUID(),
          ...(catalogItemId ? { catalogItemId } : {}),
        }),
      })
      const body = await res.json().catch(() => null)

      let patch: Partial<ThreadEntry>
      if (res.ok && body?.job?.status === 'completed' && body?.asset?.content) {
        patch = {
          status: 'completed',
          content: body.asset.content,
          model: body.job.model,
        }
      } else {
        patch = {
          status: 'failed',
          error: body?.job?.error_message ?? body?.error ?? 'İçerik üretilemedi. Lütfen tekrar deneyin.',
        }
      }
      setThread((prev) => prev.map((entry) => (entry.key === entryKey ? { ...entry, ...patch } : entry)))

      // Hata durumunda kullanıcının yazdığı istek korunur (boş alana geri yüklenir).
      if (patch.status === 'failed') {
        setValue((current) => (current.trim() === '' ? prompt : current))
      } else {
        setValue('')
        setSelectedCatalogItemId('')
      }
    } catch {
      setThread((prev) =>
        prev.map((entry) =>
          entry.key === entryKey
            ? { ...entry, status: 'failed', error: 'İçerik üretilemedi. Lütfen tekrar deneyin.' }
            : entry
        )
      )
      setValue((current) => (current.trim() === '' ? prompt : current))
    }
  }

  const canSend = workspaceChecked && !!workspaceId && value.trim().length > 0 && !sending

  const handleSend = () => {
    if (!canSend) return
    if (creativeMode) {
      void sendCreative()
      return
    }
    void sendPrompt(value.trim(), selectedCatalogItemId || null)
  }

  const handleCopy = async (entry: ThreadEntry) => {
    if (!entry.content) return
    try {
      await navigator.clipboard.writeText(entry.content)
      setCopiedKey(entry.key)
      setTimeout(() => setCopiedKey((current) => (current === entry.key ? null : current)), 2000)
    } catch {
      // Clipboard unavailable (permissions) — content remains visible to select manually.
    }
  }

  // ---------------------------------------------------------------------------
  // Creative mode (Reklam Görseli): source image + campaign text →
  // /api/ai/creative → image result with programmatic Turkish overlay.
  // ---------------------------------------------------------------------------
  const [creativeMode, setCreativeMode] = React.useState(false)
  const [campaignTitle, setCampaignTitle] = React.useState('')
  const [priceText, setPriceText] = React.useState('')
  const [discountText, setDiscountText] = React.useState('')
  const [format, setFormat] = React.useState<'1:1' | '4:5'>('4:5')

  const uploadedImage = attachments.find(
    (a) => a.status === 'uploaded' && a.mediaType === 'image' && a.mediaId
  )

  const sendCreative = async () => {
    if (!uploadedImage?.mediaId) {
      setNotice('Reklam görseli için önce bir ürün fotoğrafı yükleyin.')
      return
    }
    const entryKey = crypto.randomUUID()
    setThread((prev) => [
      {
        key: entryKey,
        prompt: value.trim() || 'Ürün fotoğrafından reklam görseli',
        productLabel,
        catalogItemId: selectedCatalogItemId || null,
        kind: 'image',
        status: 'pending',
        startedAt: Date.now(),
      },
      ...prev,
    ])

    try {
      const res = await fetch('/api/ai/creative', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceMediaId: uploadedImage.mediaId,
          prompt: value.trim() || 'Profesyonel bir reklam görseli hazırla.',
          format,
          campaignTitle: campaignTitle.trim() || undefined,
          priceText: priceText.trim() || undefined,
          discountText: discountText.trim() || undefined,
        }),
      })
      const body = await res.json().catch(() => null)

      let patch: Partial<ThreadEntry>
      if (res.ok && body?.asset?.previewUrl) {
        patch = {
          status: 'completed',
          imageUrl: body.asset.previewUrl,
          model: body.job?.model,
        }
      } else {
        patch = { status: 'failed', error: body?.error ?? 'Görsel üretilemedi. Lütfen tekrar deneyin.' }
      }
      setThread((prev) => prev.map((entry) => (entry.key === entryKey ? { ...entry, ...patch } : entry)))
    } catch {
      setThread((prev) =>
        prev.map((entry) =>
          entry.key === entryKey ? { ...entry, status: 'failed', error: 'Görsel üretilemedi. Lütfen tekrar deneyin.' } : entry
        )
      )
    }
  }

  const pendingCount = thread.filter((entry) => entry.status === 'pending').length

  return (
    <div
      className="relative flex max-md:h-[calc(100dvh-3.5rem)] max-md:-mb-24 flex-col overflow-hidden md:h-[100dvh]"
      onDragOver={(event) => {
        event.preventDefault()
        setDragActive(true)
      }}
      onDragLeave={(event) => {
        if (event.currentTarget.contains(event.relatedTarget as Node)) return
        setDragActive(false)
      }}
      onDrop={(event) => {
        event.preventDefault()
        setDragActive(false)
        void pickFiles(event.dataTransfer?.files ?? null)
      }}
    >
      {/* Scrollable workspace: header + recommendations + request/result history */}
      <div ref={scrollRef} data-agent-scroll className="flex-1 overflow-y-auto px-4 pt-6 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl pb-8">
          {children}

          {thread.length > 0 && (
            <section aria-label="İstek ve sonuç geçmişi" className="mt-8">
              <h2 className="text-lg font-bold text-text-primary">İstek ve Sonuçlar</h2>
              <div className="mt-4 space-y-4">
                {thread.map((entry) => (
                  <article key={entry.key} className="rounded-2xl border border-border bg-surface p-5">                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">İsteğiniz</p>
                        <p className="mt-1 whitespace-pre-wrap text-sm text-text-primary">{entry.prompt}</p>
                        {entry.productLabel && (
                          <p className="mt-1 text-xs text-text-secondary">Ürün: {entry.productLabel}</p>
                        )}
                      </div>
                      <span
                        className={[
                          'shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold',
                          entry.status === 'completed'
                            ? 'border-color-success bg-color-success/10 text-color-success'
                            : entry.status === 'failed'
                              ? 'border-color-error bg-color-error/10 text-color-error-strong'
                              : 'border-color-info bg-color-info/10 text-color-info',
                        ].join(' ')}
                      >
                        {entry.status === 'completed' ? 'Tamamlandı' : entry.status === 'failed' ? 'Başarısız' : 'Hazırlanıyor'}
                      </span>
                    </div>

                    {/* Honest loading state: single aggregate status + elapsed
                        time (the inline API exposes no stage events). */}
                    {entry.status === 'pending' && (
                      <div className="mt-4 flex items-center gap-3 rounded-xl bg-bg-primary p-4" role="status">
                        <span className="h-5 w-5 animate-spin rounded-full border-2 border-brand-primary border-t-transparent" aria-hidden="true" />
                        <p className="text-sm font-medium text-text-primary">
                          PILUS içeriğinizi hazırlıyor… {Math.max(1, Math.round((Date.now() - entry.startedAt) / 1000))} s
                        </p>
                      </div>
                    )}

                    {entry.status === 'completed' && entry.kind === 'image' && entry.imageUrl && (
                      <div className="mt-4 rounded-xl bg-bg-primary p-4">
                        {/* eslint-disable-next-line @next/next/no-img-element -- kısa ömürlü signed URL */}
                        <img
                          src={entry.imageUrl}
                          alt="Üretilen reklam görseli"
                          className="max-h-96 w-auto max-w-full rounded-lg border border-border"
                        />
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <a
                            href={entry.imageUrl}
                            download
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex h-9 items-center rounded-lg border border-border bg-surface px-3 text-sm font-medium text-text-secondary transition-colors hover:border-brand-primary/40 hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                          >
                            İndir
                          </a>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={sending}
                            onClick={() => void sendCreative()}
                          >
                            Yeniden dene
                          </Button>
                          <span className="text-[11px] text-text-muted">
                            {entry.productLabel ? `Ürün: ${entry.productLabel} · ` : ''}Model: {entry.model ?? '—'}
                          </span>
                        </div>
                      </div>
                    )}

                    {entry.status === 'completed' && entry.kind === 'text' && entry.content && (
                      <div className="mt-4 rounded-xl bg-bg-primary p-4">
                        <p className="whitespace-pre-wrap text-sm leading-relaxed text-text-primary">{entry.content}</p>
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <Button variant="secondary" size="sm" onClick={() => void handleCopy(entry)}>
                            <CopyIcon size={14} />
                            {copiedKey === entry.key ? 'Kopyalandı' : 'Kopyala'}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={sending}
                            onClick={() => void sendPrompt(entry.prompt, entry.catalogItemId)}
                          >
                            Yeniden dene
                          </Button>
                          <span className="text-[11px] text-text-muted">
                            {entry.productLabel ? `Ürün: ${entry.productLabel} · ` : ''}Model: {entry.model ?? '—'}
                          </span>
                        </div>
                      </div>
                    )}

                    {entry.status === 'failed' && (
                      <div className="mt-4 rounded-xl bg-bg-primary p-4">
                        <p className="flex items-start gap-2 text-sm text-color-error-strong" role="alert">
                          <InfoIcon size={15} className="mt-0.5 shrink-0" />
                          {entry.error ?? 'İçerik üretilemedi. Lütfen tekrar deneyin.'}
                        </p>
                        <Button
                          variant="secondary"
                          size="sm"
                          className="mt-3"
                          disabled={sending}
                          onClick={() => void sendPrompt(entry.prompt, entry.catalogItemId)}
                        >
                          Yeniden dene
                        </Button>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* Örnek istekler — seçildiğinde alttaki composer alanını doldurur. */}
          <section aria-labelledby="examples-title" className="mt-8">
            <h2 id="examples-title" className="text-lg font-bold text-text-primary">
              Hızlı Başlangıç
            </h2>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              {EXAMPLE_REQUESTS.map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => setValue(example)}
                  className="rounded-full border border-border bg-surface px-4 py-2 text-left text-sm text-text-secondary transition-colors hover:border-brand-primary/40 hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-offset-2"
                >
                  {example}
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Drag overlay */}
      {dragActive && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-none border-2 border-dashed border-brand-primary bg-soft/70">
          <p className="rounded-full bg-surface px-4 py-2 text-sm font-semibold text-brand-primary shadow-sm">
            Dosyaları bırakın — otomatik yüklenir
          </p>
        </div>
      )}

      {/* Sticky composer */}
      <div className="shrink-0 border-t border-border bg-surface px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 max-md:pb-[calc(4.25rem+env(safe-area-inset-bottom))] sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl">
          <div
            className={[
              'rounded-2xl border bg-surface transition-colors focus-within:border-border-focus',
              dragActive ? 'border-brand-primary' : 'border-border',
            ].join(' ')}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept={MEDIA_ACCEPT}
              multiple
              className="sr-only"
              onChange={(event) => void pickFiles(event.target.files)}
              aria-hidden="true"
              tabIndex={-1}
            />

            <MediaAttachmentList
              attachments={attachments}
              onRetry={handleRetry}
              onRemove={(attachment) => void handleRemove(attachment)}
            />

            {catalogItems.length > 0 && (
              <div className="px-4 pt-3">
                <label htmlFor="agent-product" className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                  Ürün / Hizmet
                </label>
                <select
                  id="agent-product"
                  value={selectedCatalogItemId}
                  onChange={(event) => setSelectedCatalogItemId(event.target.value)}
                  className="w-full rounded-lg border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                >
                  <option value="">Seçilmedi</option>
                  {catalogItems.map((item) => (
                    <option key={item.id} value={item.id}>
                      [{item.type === 'service' ? 'Hizmet' : 'Ürün'}] {item.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Mod seçimi: Metin | Reklam Görseli */}
            <div className="flex items-center gap-1 px-4 pt-3" role="group" aria-label="İçerik modu">
              <button
                type="button"
                aria-pressed={!creativeMode}
                onClick={() => setCreativeMode(false)}
                className={[
                  'rounded-full px-3 py-1 text-xs font-semibold transition-colors',
                  !creativeMode ? 'bg-soft text-brand-primary' : 'text-text-muted hover:text-text-primary',
                ].join(' ')}
              >
                Metin
              </button>
              <button
                type="button"
                aria-pressed={creativeMode}
                onClick={() => setCreativeMode(true)}
                className={[
                  'rounded-full px-3 py-1 text-xs font-semibold transition-colors',
                  creativeMode ? 'bg-soft text-brand-primary' : 'text-text-muted hover:text-text-primary',
                ].join(' ')}
              >
                Reklam Görseli
              </button>
            </div>

            {creativeMode && (
              <div className="px-4 pt-2">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={campaignTitle}
                    onChange={(event) => setCampaignTitle(event.target.value)}
                    placeholder="Kampanya başlığı (opsiyonel)"
                    maxLength={80}
                    className="w-full rounded-lg border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                    aria-label="Kampanya başlığı"
                  />
                  <input
                    value={priceText}
                    onChange={(event) => setPriceText(event.target.value)}
                    placeholder="Fiyat (örn. 79,90 TL)"
                    maxLength={40}
                    className="w-full rounded-lg border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                    aria-label="Fiyat"
                  />
                  <input
                    value={discountText}
                    onChange={(event) => setDiscountText(event.target.value)}
                    placeholder="İndirim (örn. %20)"
                    maxLength={60}
                    className="w-full rounded-lg border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                    aria-label="İndirim"
                  />
                  <select
                    value={format}
                    onChange={(event) => setFormat(event.target.value as '1:1' | '4:5')}
                    className="w-full rounded-lg border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                    aria-label="Görsel formatı"
                  >
                    <option value="4:5">Instagram 4:5</option>
                    <option value="1:1">Kare 1:1</option>
                  </select>
                </div>
                <p className="mt-1.5 text-[11px] text-text-muted">
                  Metinler programatik olarak eklenir — AI görsele yazmaz, fiyatlar her zaman doğru görünür.
                </p>
              </div>
            )}

            <label htmlFor="agent-message" className="sr-only">
              PILUS&apos;a yapmak istediğinizi anlatın
            </label>
            <textarea
              id="agent-message"
              value={value}
              onChange={(event) => setValue(event.target.value)}
              placeholder="PILUS'a ne yapmak istediğinizi anlatın..."
              rows={2}
              className="w-full resize-none bg-transparent px-4 pt-3 pb-2 text-base text-text-primary placeholder:text-text-muted focus:outline-none"
            />

            <div className="flex items-center justify-between gap-3 px-4 pb-3">
              <div className="flex min-w-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={!workspaceChecked || !workspaceId}
                  title={
                    !workspaceChecked
                      ? 'Yükleniyor…'
                      : !workspaceId
                        ? 'Medya eklemek için önce işletmenizi oluşturun.'
                        : 'Fotoğraf/video ekleyin (JPEG, PNG, WebP — 10 MB; MP4, MOV — 50 MB) veya dosyaları sürükleyip bırakın'
                  }
                  className="inline-flex h-9 shrink-0 items-center gap-2 rounded-lg bg-bg-secondary px-3 text-sm font-medium text-text-secondary transition-colors hover:bg-bg-tertiary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ImagePlusIcon size={16} />
                  <span className="max-sm:hidden">Medya</span>
                </button>
                {pendingCount > 0 && (
                  <span className="truncate text-xs text-text-secondary">
                    {pendingCount} istek hazırlanıyor…
                  </span>
                )}
              </div>

              <Button
                variant="primary"
                size="sm"
                loading={sending}
                disabled={!canSend}
                onClick={handleSend}
                title={canSend ? 'İçeriği üret' : 'Önce ne hazırlamamı istediğinizi yazın.'}
              >
                {sending ? 'Hazırlanıyor…' : 'Gönder'}
                {!sending && <SendIcon size={15} />}
              </Button>
            </div>
          </div>

          {notice && (
            <p className="mt-2 flex items-start gap-2 text-xs text-color-error-strong" role="alert">
              <InfoIcon size={14} className="mt-0.5 shrink-0" />
              {notice}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
