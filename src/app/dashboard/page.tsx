'use client'

// Screen 1 — Agent (main product screen). Warm hero, composer and the
// recent-tasks section. No AI backend yet: the composer never fakes answers
// and there is no fake task data — only a professional empty state.

import { DashboardHeader } from '@/components/dashboard/dashboard-header'
import { AgentComposer } from '@/components/dashboard/agent-composer'
import { EmptyState } from '@/components/dashboard/empty-state'
import { InboxIcon, SparklesIcon } from '@/components/dashboard/icons'

export default function AgentPage() {
  return (
    <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mx-auto max-w-3xl">
        <DashboardHeader
          title="Agent"
          description="İşletmeniz için pazarlama işlerini birlikte hazırlayalım."
        />

        {/* Karşılama */}
        <section
          aria-labelledby="agent-hero-title"
          className="rounded-2xl bg-soft px-6 py-10 text-center sm:px-10 sm:py-12"
        >
          <div className="mx-auto mb-5 flex h-11 w-11 items-center justify-center rounded-full bg-surface text-brand-primary shadow-sm">
            <SparklesIcon size={22} />
          </div>
          <h2
            id="agent-hero-title"
            className="text-balance text-2xl font-bold tracking-tight text-text-primary sm:text-display-lg"
          >
            Bugün işletmeniz için ne hazırlayalım?
          </h2>
          <p className="mx-auto mt-3 max-w-md text-pretty text-sm text-text-secondary sm:text-base">
            Bir fotoğraf yükleyin veya yapmak istediğinizi anlatın. Gerisini
            PILUS&apos;a bırakın.
          </p>
        </section>

        {/* Composer */}
        <section aria-label="Agent mesajı" className="mt-6">
          <AgentComposer />
        </section>

        {/* Son görevler */}
        <section aria-labelledby="recent-tasks-title" className="mt-10 lg:mt-12">
          <h2 id="recent-tasks-title" className="text-lg font-bold text-text-primary">
            Son görevler
          </h2>
          <EmptyState
            icon={<InboxIcon size={24} />}
            title="Henüz bir göreviniz yok."
            description="İlk görevinizi Agent ile başlatabilirsiniz."
          />
        </section>
      </div>
    </main>
  )
}
