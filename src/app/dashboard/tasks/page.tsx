'use client'

// Screen 2 — Görevler: the task-based AI Operator view. Tasks move through
// proposed → approved → processing → completed | failed (or rejected/canceled)
// only by explicit user decisions. Generated content is shown per task.

import * as React from 'react'
import { DashboardHeader } from '@/components/dashboard/dashboard-header'
import { Button } from '@/components/ui/button'
import { InfoIcon } from '@/components/dashboard/icons'

interface MarketingTask {
  id: string
  title: string
  objective: string
  content_type: string
  target_audience: string | null
  required_media: string | null
  expected_output: string | null
  missing_info: string[]
  status: string
  error_message: string | null
  created_at: string
}

interface ExecutionView {
  job_id: string
  status: string
  content: string | null
  created_at: string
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

const STATUS_LABELS: Record<string, string> = {
  proposed: 'Onay bekliyor',
  approved: 'Onaylandı',
  processing: 'İşleniyor',
  completed: 'Tamamlandı',
  failed: 'Başarısız',
  rejected: 'Reddedildi',
  canceled: 'İptal edildi',
}

const STATUS_STYLES: Record<string, string> = {
  proposed: 'border-color-warning bg-color-warning/10 text-color-warning',
  approved: 'border-color-info text-color-info',
  processing: 'border-color-info bg-color-info/10 text-color-info',
  completed: 'border-color-success bg-color-success/10 text-color-success',
  failed: 'border-color-error bg-color-error/10 text-color-error-strong',
  rejected: 'border-border text-text-muted',
  canceled: 'border-border text-text-muted',
}

const FILTERS = [
  { id: '', label: 'Tümü' },
  { id: 'proposed', label: 'Onay bekleyen' },
  { id: 'processing', label: 'Devam eden' },
  { id: 'completed', label: 'Tamamlanan' },
  { id: 'failed', label: 'Başarısız' },
  { id: 'rejected', label: 'Reddedilen' },
] as const

export default function TasksPage() {
  const [tasks, setTasks] = React.useState<MarketingTask[]>([])
  const [executions, setExecutions] = React.useState<Record<string, ExecutionView[]>>({})
  const [loading, setLoading] = React.useState(true)
  const [activeFilter, setActiveFilter] = React.useState('')
  const [actionError, setActionError] = React.useState<string | null>(null)
  const [busyId, setBusyId] = React.useState<string | null>(null)
  const [openContent, setOpenContent] = React.useState<string | null>(null)

  const load = React.useCallback(async () => {
    const res = await fetch('/api/ai/tasks?limit=50')
    if (res.ok) {
      const body = await res.json().catch(() => null)
      setTasks(Array.isArray(body?.tasks) ? body.tasks : [])
    }
    setLoading(false)
  }, [])

  React.useEffect(() => {
    void load()
  }, [load])

  const loadExecutions = React.useCallback(async (taskId: string) => {
    const res = await fetch(`/api/ai/tasks/${taskId}`)
    if (res.ok) {
      const body = await res.json().catch(() => null)
      setExecutions((prev) => ({ ...prev, [taskId]: body?.executions ?? [] }))
    }
  }, [])

  const act = async (taskId: string, action: 'approve' | 'reject') => {
    setBusyId(taskId)
    setActionError(null)
    const res = await fetch(`/api/ai/tasks/${taskId}/${action}`, { method: 'POST' })
    const body = await res.json().catch(() => null)
    if (!res.ok) {
      setActionError(body?.error ?? 'İşlem başarısız oldu.')
      setBusyId(null)
      return
    }
    if (action === 'approve' && body?.task?.status === 'completed') {
      await loadExecutions(taskId)
    }
    await load()
    setBusyId(null)
  }

  const visible = activeFilter ? tasks.filter((t) => t.status === activeFilter) : tasks

  return (
    <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mx-auto max-w-4xl">
        <DashboardHeader
          title="Görevler"
          description="AI operatörün hazırladığı pazarlama görevlerini onaylayın ve takip edin."
        />

        <div
          role="group"
          aria-label="Görev durumu filtreleri"
          className="-mx-4 mb-2 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
        >
          {FILTERS.map((filter) => {
            const active = activeFilter === filter.id
            return (
              <button
                key={filter.id}
                type="button"
                aria-pressed={active}
                onClick={() => setActiveFilter(filter.id)}
                className={[
                  'h-9 shrink-0 whitespace-nowrap rounded-full border px-4 text-sm font-medium transition-colors',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-offset-2',
                  active
                    ? 'border-transparent bg-text-primary text-white'
                    : 'border-border bg-surface text-text-secondary hover:text-text-primary',
                ].join(' ')}
              >
                {filter.label}
              </button>
            )
          })}
        </div>

        {actionError && (
          <p className="mb-3 flex items-start gap-2 rounded-xl border border-border bg-surface p-3 text-sm text-color-error-strong" role="alert">
            <InfoIcon size={15} className="mt-0.5 shrink-0" />
            {actionError}
          </p>
        )}

        {loading ? (
          <div className="space-y-3">
            {[0, 1].map((i) => (
              <div key={i} className="h-28 animate-pulse rounded-2xl border border-border bg-surface" />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
            <h2 className="text-lg font-bold text-text-primary">Bu durumda görev yok</h2>
            <p className="mt-1 max-w-sm text-sm text-text-secondary">
              Agent ekranından AI önerisi üretin; beğendiğiniz öneriyi görev olarak oluşturun, buradan onaylayın.
            </p>
          </div>
        ) : (
          <ul className="space-y-4">
            {visible.map((task) => {
              const busy = busyId === task.id
              const taskExecutions = executions[task.id]
              const latestContent =
                taskExecutions?.find((e) => e.status === 'completed' && e.content)?.content ?? null
              return (
                <li key={task.id} className="rounded-2xl border border-border bg-surface p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLES[task.status] ?? 'border-border text-text-muted'}`}>
                      {STATUS_LABELS[task.status] ?? task.status}
                    </span>
                    <span className="rounded-full bg-soft px-2.5 py-0.5 text-xs font-semibold text-brand-primary">
                      {CONTENT_TYPE_LABELS[task.content_type] ?? task.content_type}
                    </span>
                    <span className="ml-auto text-xs text-text-muted">
                      {new Date(task.created_at).toLocaleDateString('tr-TR')}
                    </span>
                  </div>

                  <h2 className="mt-2 text-base font-bold text-text-primary">{task.title}</h2>
                  <p className="mt-1 text-sm text-text-secondary">{task.objective}</p>

                  {task.target_audience && (
                    <p className="mt-2 text-xs text-text-secondary">
                      <span className="font-semibold text-text-muted">Hedef kitle: </span>
                      {task.target_audience}
                    </p>
                  )}
                  {task.required_media && (
                    <p className="mt-1 text-xs text-text-secondary">
                      <span className="font-semibold text-text-muted">Gerekli medya: </span>
                      {task.required_media}
                    </p>
                  )}

                  {task.missing_info.length > 0 && (
                    <ul className="mt-3 space-y-1 rounded-xl bg-bg-primary p-3">
                      {task.missing_info.map((info) => (
                        <li key={info} className="flex items-start gap-2 text-xs text-text-secondary">
                          <InfoIcon size={13} className="mt-0.5 shrink-0 text-color-warning" />
                          {info}
                        </li>
                      ))}
                    </ul>
                  )}

                  {task.status === 'failed' && task.error_message && (
                    <p className="mt-3 text-xs text-color-error-strong">{task.error_message}</p>
                  )}

                  {/* Completed content (approved execution) */}
                  {task.status === 'completed' && (
                    <div className="mt-3 rounded-xl bg-bg-primary p-4">
                      {latestContent ? (
                        <>
                          <p className="whitespace-pre-wrap text-sm leading-relaxed text-text-primary">{latestContent}</p>
                          <button
                            type="button"
                            onClick={() => setOpenContent(openContent === task.id ? null : task.id)}
                            className="mt-2 text-xs font-medium text-brand-primary hover:underline"
                          >
                            {openContent === task.id ? 'Gizle' : 'Tamamını göster'}
                          </button>
                        </>
                      ) : (
                        <>
                          <p className="text-xs text-text-secondary">İçerik yükleniyor…</p>
                          <Button variant="secondary" size="sm" className="mt-2" onClick={() => void loadExecutions(task.id)}>
                            İçeriği Göster
                          </Button>
                        </>
                      )}
                    </div>
                  )}

                  {/* Status-appropriate actions */}
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    {task.status === 'proposed' && (
                      <>
                        <Button
                          variant="primary"
                          size="sm"
                          loading={busy}
                          onClick={() => void act(task.id, 'approve')}
                        >
                          Onayla ve Üret
                        </Button>
                        <Button variant="ghost" size="sm" disabled={busy} onClick={() => void act(task.id, 'reject')}>
                          Reddet
                        </Button>
                      </>
                    )}
                    {task.status === 'failed' && (
                      <Button variant="secondary" size="sm" loading={busy} onClick={() => void act(task.id, 'approve').then(() => void loadExecutions(task.id))}>
                        Tekrar Dene
                      </Button>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </main>
  )
}
