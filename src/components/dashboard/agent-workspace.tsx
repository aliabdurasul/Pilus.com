'use client'

// SERVER-CLIENT Agent workspace: fixed-height vertical layout — scrollable
// conversation area (AI recommendations + persistent message history) and a
// sticky bottom composer. Only the conversation area scrolls; the composer
// stays reachable on desktop and mobile (dvh + tab-bar offsets).
//
// Conversation persistence: messages live in the conversations tables
// (Phase 2.7.1) and survive reloads. The unified composer routes
// automatically: image attachments → creative pipeline, plain text → text
// generation. Results are never faked.

import * as React from 'react'
import Link from 'next/link'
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
  /** Persisted message ids (user + assistant) for this entry. */
  messageIds?: string[]
  conversationId?: string
}

interface MediaPreview {
  id: string
  previewUrl: string
  filename: string
}

interface AssetPreview {
  job_id: string
  asset_id: string
  previewUrl: string
  format: string | null
}

interface ConversationListItem {
  id: string
  title: string
  updated_at: string
}

interface ConversationMessage {
  id: string
  role: 'user' | 'assistant'
  text: string
  media_ids: string[]
  generation_job_id: string | null
  created_at: string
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

  // Conversation persistence state
  const [conversationId, setConversationId] = React.useState<string | null>(null)
  const [conversationTitle, setConversationTitle] = React.useState<string | null>(null)
  const [conversations, setConversations] = React.useState<ConversationListItem[]>([])
  const [conversationsOpen, setConversationsOpen] = React.useState(false)
  const [hydratedMedia, setHydratedMedia] = React.useState<MediaPreview[]>([])
  const [hydratedAssets, setHydratedAssets] = React.useState<AssetPreview[]>([])
  const [historyLoading, setHistoryLoading] = React.useState(true)

  const fileInputRef = React.useRef<HTMLInputElement>(null)
  const textareaRef = React.useRef<HTMLTextAreaElement>(null)
  const xhrsRef = React.useRef(new Map<string, XMLHttpRequest>())
  const scrollRef = React.useRef<HTMLDivElement>(null)

  // Auto-grow composer: grows with the text up to the cap; past the cap the
  // textarea scrolls internally instead of pushing the composer taller.
  React.useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`
  }, [value])

  const sending = thread.some((entry) => entry.status === 'pending')

  // Auto-scroll to the newest entry (top of the thread) when it is added or
  // its result arrives.
  const threadSignature = `${thread.length}:${thread.map((e) => e.status).join('|')}`
  React.useEffect(() => {
    if (thread.length === 0) return
    scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
  }, [threadSignature]) // eslint-disable-line react-hooks/exhaustive-deps -- intentional signature

  const loadConversation = React.useCallback(async (conversationId: string) => {
    setHistoryLoading(true)
    const res = await fetch(`/api/conversations/${conversationId}`)
    if (res.ok) {
      const body = await res.json().catch(() => null)
      setConversationId(conversationId)
      setConversationTitle(body?.conversation?.title ?? null)
      setHydratedMedia(body?.media ?? [])
      setHydratedAssets(body?.assets ?? [])
      // Rebuild the thread from persisted messages (chronological).
      // Each user message becomes an entry; the next assistant message
      // completes it. User messages without an assistant reply are honest
      // failed entries — nothing is dropped.
      const entries: ThreadEntry[] = []
      let lastUserEntry: ThreadEntry | null = null
      for (const msg of body?.messages ?? []) {
        if (msg.role === 'user') {
          const entry: ThreadEntry = {
            key: msg.id,
            prompt: msg.text,
            productLabel: null,
            catalogItemId: msg.catalog_item_id,
            kind: 'text',
            status: 'failed',
            error: 'Üretim tamamlanmadı.',
            startedAt: Date.parse(msg.created_at),
            conversationId: conversationId as string,
          }
          entries.push(entry)
          lastUserEntry = entry
        } else if (msg.role === 'assistant' && lastUserEntry) {
          const asset = (body?.assets ?? []).find((a: { job_id: string }) => a.job_id === msg.generation_job_id)
          lastUserEntry.kind = asset ? 'image' : 'text'
          lastUserEntry.status = 'completed'
          if (asset?.previewUrl) lastUserEntry.imageUrl = asset.previewUrl
          else if (msg.text) lastUserEntry.content = msg.text
          lastUserEntry = null
        }
      }
      setThread(entries)
    }
    setHistoryLoading(false)
  }, [])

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

      // Existing conversations (newest first).
      const convRes = await fetch('/api/conversations')
      if (convRes.ok && mounted) {
        const convBody = await convRes.json().catch(() => null)
        const list = (Array.isArray(convBody?.conversations) ? convBody.conversations : []) as ConversationListItem[]
        setConversations(list)
        if (list.length > 0) {
          setConversationId(list[0].id)
          setConversationTitle(list[0].title)
          await loadConversation(list[0].id)
          return
        }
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
  }, [loadConversation])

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
  // Send: unified routing — image attachments → creative pipeline, plain
  // text → text generation. The user message is persisted first, then the
  // assistant reply is persisted with the generation job reference.
  // ---------------------------------------------------------------------------
  const ensureConversation = async (): Promise<string | null> => {
    if (conversationId) return conversationId
    const res = await fetch('/api/conversations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(workspaceId ? { workspaceId } : {}),
    })
    if (!res.ok) return null
    const body = await res.json().catch(() => null)
    const id = body?.conversation?.id ?? null
    if (id) {
      setConversationId(id)
      setConversations((prev) => [{ id, title: body.conversation.title, updated_at: body.conversation.updated_at }, ...prev])
    }
    return id
  }

  const persistMessage = async (conversationId: string, role: 'user' | 'assistant', text: string, refs: { mediaIds?: string[]; generationJobId?: string | null; catalogItemId?: string | null }) => {
    try {
      const res = await fetch(`/api/conversations/${conversationId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role, text, ...refs }),
        // Survive a page reload/navigation that races this fire-and-forget
        // request — without it an immediate reload silently loses the reply.
        keepalive: true,
      })
      if (!res.ok) {
        // HTTP failures must not pass silently, but message text and any
        // tokens are never logged — only the status and the message role.
        console.error('[conversations] message persist failed:', res.status, role)
      }
    } catch (err) {
      console.error('[conversations] message persist network error:', err instanceof Error ? err.name : 'unknown', role)
    }
  }

  const sendPrompt = async (prompt: string, catalogItemId: string | null, mediaIds: string[] = []) => {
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

    // Persist conversation + user message before generation.
    const convId = await ensureConversation()
    if (convId) await persistMessage(convId, 'user', prompt, { mediaIds, catalogItemId })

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

      // Persist the assistant reply with the generation job reference — AFTER
      // the UI patch so a slow messages POST never keeps the card "pending"
      // or blocks the composer. The user message was persisted before the
      // generation, so a reload in this window degrades honestly, not silently.
      if (patch.status === 'completed' && body?.job?.id && convId) {
        void persistMessage(convId, 'assistant', body.asset.content, { generationJobId: body.job.id })
      }

      // Success clears the field ONLY if the user hasn't already typed a new
      // request while the generation was running. Failure keeps their text.
      if (patch.status === 'failed') {
        setValue((current) => (current.trim() === '' ? prompt : current))
      } else {
        setValue((current) => (current === prompt ? '' : current))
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

  const canSend =
    workspaceChecked &&
    !!workspaceId &&
    !historyLoading &&
    !sending &&
    (value.trim().length > 0 ||
      attachments.some((a) => a.status === 'uploaded' && a.mediaType === 'image'))

  // Why sending is unavailable right now — rendered inline, because `title`
  // hints are invisible on touch devices.
  const sendDisabledReason: string | null = !workspaceChecked || historyLoading
    ? 'PILUS bağlanıyor…'
    : !workspaceId
      ? null // needs navigation — rendered as a link row below
      : sending
        ? null // the button already shows the loading state
        : 'Göndermek için bir istek yazın veya ürün fotoğrafı ekleyin.'

  // Same-tick double-submit guard: `sending` only becomes true after a render,
  // so two rapid clicks (or Enter+click) could both pass `canSend`. The ref
  // blocks same-tick repeats and is released once the pending entry exists.
  const inFlightRef = React.useRef(false)
  React.useEffect(() => {
    if (sending) inFlightRef.current = false
  }, [sending])

  // Unified routing: an uploaded image attachment always routes to the
  // creative pipeline (source image for the ad visual); plain text goes to
  // text generation. There is no manual mode switch to forget.
  const handleSend = () => {
    if (inFlightRef.current || !canSend) return
    inFlightRef.current = true
    if (uploadedImage?.mediaId) {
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
  // Reklam görseli akışı: ekli ürün fotoğrafı + istek → /api/ai/creative →
  // görsel sonuç (programatik Türkçe overlay dahil). Kullanıcı mesajı üretim
  // öncesi, görsel sonucu iş referansıyla üretim sonrası persist edilir.
  // ---------------------------------------------------------------------------
  const uploadedImage = attachments.find(
    (a) => a.status === 'uploaded' && a.mediaType === 'image' && a.mediaId
  )

  const sendCreative = async () => {
    const sourceMediaId = uploadedImage?.mediaId
    if (!sourceMediaId) {
      setNotice('Reklam görseli için önce bir ürün fotoğrafı yükleyin.')
      return
    }
    const entryKey = crypto.randomUUID()
    const prompt = value.trim() || 'Ürün fotoğrafından reklam görseli'
    const label = catalogItems.find((c) => c.id === selectedCatalogItemId)?.name ?? null
    setThread((prev) => [
      {
        key: entryKey,
        prompt,
        productLabel: label,
        catalogItemId: selectedCatalogItemId || null,
        kind: 'image',
        status: 'pending',
        startedAt: Date.now(),
      },
      ...prev,
    ])

    // Persist conversation + user message (with attachment refs) first.
    const convId = await ensureConversation()
    if (convId) {
      await persistMessage(convId, 'user', prompt, {
        mediaIds: attachments.filter((a) => a.status === 'uploaded' && a.mediaId).map((a) => a.mediaId!),
        catalogItemId: selectedCatalogItemId || null,
      })
    }

    try {
      const res = await fetch('/api/ai/creative', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceMediaId,
          prompt: value.trim() || 'Profesyonel bir reklam görseli hazırla.',
          format: '4:5',
        }),
      })
      const body = await res.json().catch(() => null)

      let patch: Partial<ThreadEntry>
      if (res.ok && body?.asset?.previewUrl) {
        patch = { status: 'completed', imageUrl: body.asset.previewUrl, model: body.job?.model }
      } else {
        patch = { status: 'failed', error: body?.error ?? 'Görsel üretilemedi. Lütfen tekrar deneyin.' }
      }
      setThread((prev) => prev.map((entry) => (entry.key === entryKey ? { ...entry, ...patch } : entry)))

      // Persist the assistant (image) reply AFTER the UI patch — same standard
      // as the text path: a slow messages POST never keeps the card pending.
      if (patch.status === 'completed' && convId) {
        void persistMessage(convId, 'assistant', body.asset.previewUrl, {
          generationJobId: body.job?.id ?? null,
        })
      }

      if (patch.status === 'completed') {
        setValue((current) => (current === prompt ? '' : current))
        setSelectedCatalogItemId('')
        // The source image was consumed by this creative run — clear the
        // composer so a stray second click cannot duplicate the job.
        setAttachments((prev) => {
          for (const a of prev) {
            if (a.previewUrl.startsWith('blob:')) URL.revokeObjectURL(a.previewUrl)
          }
          return []
        })
      }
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
      {/* Scrollable workspace: header + conversations + recommendations + thread */}
      <div ref={scrollRef} data-agent-scroll className="flex-1 overflow-y-auto px-4 pt-6 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl pb-8">
          {children}

          {thread.length > 0 && (
            <section aria-label="İstek ve sonuç geçmişi" className="mt-8">
              <h2 className="text-lg font-bold text-text-primary">İstek ve Sonuçlar</h2>
              <div className="mt-4 space-y-4">
                {thread.map((entry) => (
                  <article key={entry.key} className="rounded-2xl border border-border bg-surface p-5">
                    <div className="flex items-start justify-between gap-3">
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

            <label htmlFor="agent-message" className="sr-only">
              PILUS&apos;a yapmak istediğinizi anlatın
            </label>
            <textarea
              id="agent-message"
              ref={textareaRef}
              value={value}
              onChange={(event) => setValue(event.target.value)}
              onKeyDown={(event) => {
                // Enter sends; Shift+Enter adds a line. IME composition
                // (mobile Turkish keyboards) is respected — no send mid-word.
                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault()
                  handleSend()
                }
              }}
              placeholder="PILUS'a ne yapmak istediğinizi anlatın..."
              rows={1}
              className="max-h-40 w-full resize-none overflow-y-auto bg-transparent px-4 pt-3 pb-2 text-base text-text-primary placeholder:text-text-muted focus:outline-none"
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
                title={canSend ? 'İçeriği üret' : (sendDisabledReason ?? 'Gönderim hazırlanıyor…')}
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

          {!canSend && !sending && !workspaceId && workspaceChecked && !historyLoading && (
            <p className="mt-2 flex items-start gap-2 text-xs text-text-secondary" role="note">
              <InfoIcon size={14} className="mt-0.5 shrink-0" />
              <span>
                Göndermeden önce{' '}
                <Link href="/dashboard/workspace" className="font-semibold text-brand-primary hover:underline">
                  işletmenizi oluşturun
                </Link>
                .
              </span>
            </p>
          )}
          {!canSend && !sending && workspaceId && sendDisabledReason && (
            <p className="mt-2 flex items-start gap-2 text-xs text-text-secondary" role="note">
              <InfoIcon size={14} className="mt-0.5 shrink-0" />
              {sendDisabledReason}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
