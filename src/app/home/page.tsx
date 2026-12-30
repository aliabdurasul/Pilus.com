'use client'

// Screen: Home — the daily business center. This phase only establishes the
// route as a consistent placeholder inside the dashboard shell: no sample
// data, no fake widgets. The full Home (approvals, daily suggestions,
// activity) ships in the next phase.

import Link from 'next/link'
import { DashboardSidebar } from '@/components/dashboard/dashboard-sidebar'
import { DashboardMobileNav } from '@/components/dashboard/dashboard-mobile-nav'
import { DashboardHeader } from '@/components/dashboard/dashboard-header'
import { EmptyState } from '@/components/dashboard/empty-state'
import { Button } from '@/components/ui/button'
import { SparklesIcon } from '@/components/dashboard/icons'

export default function HomePage() {
  return (
    <div className="min-h-screen bg-bg-primary text-text-primary">
      <DashboardSidebar />
      <DashboardMobileNav />
      {/* Mobile: extra bottom padding so the fixed tab bar never covers content. */}
      <div className="pb-24 md:pb-0 md:pl-60">
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto max-w-3xl">
            <DashboardHeader title="Home" description="İşletmenizin günlük merkezi." />
            <EmptyState
              icon={<SparklesIcon size={20} />}
              title="Home ekranı hazırlanıyor"
              description="Onay bekleyen işler, PILUS&apos;un günlük önerileri ve son aktiviteler burada bir arada olacak. Şimdilik tüm işleriniz AI Workspace&apos;te."
              action={
                <Link href="/dashboard" className="inline-flex">
                  <Button variant="primary" size="md">
                    <SparklesIcon size={15} />
                    AI Workspace&apos;e Git
                  </Button>
                </Link>
              }
            />
          </div>
        </main>
      </div>
    </div>
  )
}
