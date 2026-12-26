'use client'

// Screen 2 — Tasks. Status filters are fully interactive on the client; there
// is no task backend yet, so every filter shows a professional empty state
// instead of fake task data.

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { DashboardHeader } from '@/components/dashboard/dashboard-header'
import { EmptyState } from '@/components/dashboard/empty-state'
import { InboxIcon } from '@/components/dashboard/icons'

const FILTERS = [
  { id: 'all', label: 'Tümü' },
  { id: 'running', label: 'Devam ediyor' },
  { id: 'pending_approval', label: 'Onay bekliyor' },
  { id: 'completed', label: 'Tamamlandı' },
  { id: 'failed', label: 'Başarısız' },
] as const

type FilterId = (typeof FILTERS)[number]['id']

export default function TasksPage() {
  const router = useRouter()
  const [activeFilter, setActiveFilter] = React.useState<FilterId>('all')

  return (
    <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mx-auto max-w-4xl">
        <DashboardHeader
          title="Görevler"
          description="Tüm görevlerinizi buradan takip edebilirsiniz."
        />

        {/* Durum filtreleri */}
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

        {/* Görev listesi — backend olmadığı için boş durum gösterilir. */}
        {activeFilter === 'all' ? (
          <EmptyState
            icon={<InboxIcon size={24} />}
            title="Henüz bir göreviniz yok."
            description="İlk görevinizi Agent ile başlatabilirsiniz."
            action={
              <Button variant="primary" onClick={() => router.push('/dashboard')}>
                Agent&apos;a Git
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={<InboxIcon size={24} />}
            title="Bu durumda görev görünmüyor."
            description="Filtreyi değiştirerek diğer görev durumlarına bakabilirsiniz."
          />
        )}
      </div>
    </main>
  )
}
