'use client'

// Agent message composer. Media upload works end-to-end: files go straight
// from the browser to the private Supabase Storage bucket (XHR progress),
// then /api/media registers server-validated metadata. Text generation is
// live (Phase 2.6.2): send posts a real generation job and renders the
// result — the composer never fakes answers.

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
import { MediaAttachmentList, MediaLibraryStrip, type ComposerAttachment, type LibraryItem } from './media-attachments'
import { ImagePlusIcon, InfoIcon, SendIcon } from './icons'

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

export function AgentComposer() {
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

  const fileInputRef = React.useRef<HTMLInputElement>(null)
  const xhrsRef = React.useRef(new Map<string, XMLHttpRequest>())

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

  // Text generation is live since Phase 2.6.2: send posts a real generation
  // job through /api/ai/generations (product context included when selected).
  const [sending, setSending] = React.useState(false)
  const [result, setResult] = React.useState<{ content: string; model: string } | null>(null)
  const [sendError, setSendError] = React.useState<string | null>(null)
  const lastRequestRef = React.useRef<{ prompt: string; catalogItemId: string | null } | null>(null)

  const canSend = workspaceChecked && !!workspaceId && value.trim().length > 0 && !sending

  const sendPrompt = async (prompt: string, catalogItemId: string | null) => {
    setSending(true)
    setSendError(null)
    setResult(null)
    lastRequestRef.current = { prompt, catalogItemId }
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
      if (!res.ok) {
        setSendError(body?.error ?? 'İçerik üretilemedi. Lütfen tekrar deneyin.')
        return
      }
      if (body?.job?.status === 'completed' && body?.asset?.content) {
        setResult({ content: body.asset.content, model: body.job.model })
      } else {
        setSendError(body?.job?.error_message ?? body?.error ?? 'İçerik üretilemedi. Lütfen tekrar deneyin.')
      }
    } catch {
      setSendError('İçerik üretilemedi. Lütfen tekrar deneyin.')
    } finally {
      setSending(false)
    }
  }

  const handleSend = () => {
    if (!canSend) return
    void sendPrompt(value.trim(), selectedCatalogItemId || null)
  }

  const handleRegenerate = () => {
    const last = lastRequestRef.current
    if (!last || sending) return
    void sendPrompt(last.prompt, last.catalogItemId)
  }

  return (
    <div>
      <div className="rounded-2xl border border-border bg-surface shadow-sm transition-colors focus-within:border-border-focus">
        <label htmlFor="agent-message" className="sr-only">
          PILUS&apos;a yapmak istediğinizi anlatın
        </label>
        <textarea
          id="agent-message"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="PILUS'a ne yapmak istediğinizi anlatın..."
          rows={3}
          className="w-full resize-none rounded-t-2xl bg-transparent px-5 py-4 text-base text-text-primary placeholder:text-text-muted focus:outline-none"
        />

        <MediaAttachmentList
          attachments={attachments}
          onRetry={handleRetry}
          onRemove={(attachment) => void handleRemove(attachment)}
        />

        {catalogItems.length > 0 && (
          <div className="border-t border-border px-5 py-3">
            <label htmlFor="agent-product" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-text-muted">
              Ürün / Hizmet (opsiyonel)
            </label>
            <select
              id="agent-product"
              value={selectedCatalogItemId}
              onChange={(event) => setSelectedCatalogItemId(event.target.value)}
              className="w-full rounded-lg border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              <option value="">Seçilmedi — genel içerik</option>
              {catalogItems.map((item) => (
                <option key={item.id} value={item.id}>
                  [{item.type === 'service' ? 'Hizmet' : 'Ürün'}] {item.name}
                </option>
              ))}
            </select>
            <p className="mt-1 text-[11px] text-text-muted">
              Seçtiğiniz ürünün adı, açıklaması ve gerçek fiyatı içeriğe bağlam olarak eklenir; bilinmeyen bilgiler uydurulmaz.
            </p>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-3">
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
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={!workspaceChecked || !workspaceId}
            title={
              !workspaceChecked
                ? 'Yükleniyor…'
                : !workspaceId
                  ? 'Medya eklemek için önce işletmenizi oluşturmanız gerekiyor.'
                  : 'Fotoğraf veya video ekleyin (JPEG, PNG, WebP — 10 MB; MP4, MOV — 50 MB)'
            }
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-bg-secondary px-3 text-sm font-medium text-text-secondary transition-colors hover:bg-bg-tertiary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ImagePlusIcon size={16} />
            Fotoğraf / Video
          </button>

          <Button
            variant="primary"
            size="sm"
            loading={sending}
            disabled={!canSend}
            onClick={handleSend}
            title={canSend ? 'İçeriği üret' : 'Önce ne hazırlamamı istediğinizi yazın.'}
          >
            Gönder
            <SendIcon size={15} />
          </Button>
        </div>
      </div>

      {sendError && (
        <div className="mt-3 rounded-xl border border-border bg-surface p-4">
          <p className="flex items-start gap-2 text-sm text-color-error-strong" role="alert">
            <InfoIcon size={15} className="mt-0.5 shrink-0" />
            {sendError}
          </p>
          {lastRequestRef.current && (
            <Button variant="secondary" size="sm" className="mt-3" onClick={handleRegenerate}>
              Yeniden dene
            </Button>
          )}
        </div>
      )}

      {result && (
        <section aria-label="Üretilen içerik" className="mt-3 rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-text-muted">Üretilen İçerik</h3>
            <Button variant="secondary" size="sm" loading={sending} onClick={handleRegenerate}>
              Yeniden Üret
            </Button>
          </div>
          <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-text-primary">{result.content}</p>
          <p className="mt-3 text-[11px] text-text-muted">Model: {result.model}</p>
        </section>
      )}

      {notice && (
        <p className="mt-2 flex items-start gap-2 text-xs text-color-error-strong" role="alert">
          <InfoIcon size={14} className="mt-0.5 shrink-0" />
          {notice}
        </p>
      )}

      {workspaceChecked && workspaceId && (
        <div className="mt-5">
          <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-text-muted">
            Son medyalar
          </p>
          <MediaLibraryStrip
            items={library}
            loading={libraryLoading}
            deletingIds={deletingIds}
            onAttach={handleLibraryAttach}
            onDelete={(item) => void handleLibraryDelete(item)}
          />
        </div>
      )}

      {workspaceChecked && !workspaceId && (
        <p className="mt-4 flex items-start gap-2 text-xs text-text-secondary">
          <InfoIcon size={14} className="mt-0.5 shrink-0 text-text-muted" />
          Medya eklemek için önce <a href="/dashboard/workspace" className="mx-1 font-semibold text-brand-primary hover:underline">işletmenizi oluşturun</a>.
        </p>
      )}

      {/* Örnek istekler — yalnızca alanı doldurur, cevap üretmez. */}
      <div className="mt-5">
        <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-text-muted">
          Örnek istekler
        </p>
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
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
      </div>
    </div>
  )
}
