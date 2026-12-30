'use client'

// Performance: honest placeholder — real analytics require connected
// Instagram publishing, which is a future phase. No sample data is faked.
// Not in the MVP navigation; the route stays functional.

import { DashboardHeader } from '@/components/dashboard/dashboard-header'
import { EmptyState } from '@/components/dashboard/empty-state'
import { InfoIcon } from '@/components/dashboard/icons'

export default function PerformancePage() {
  return (
    <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mx-auto max-w-3xl">
        <DashboardHeader
          title="Performans"
          description="İçeriklerinizin erişim ve etkileşim metrikleri."
        />
        <EmptyState
          icon={<InfoIcon size={20} />}
          title="Performans verileri yakında"
          description="Instagram hesabınız bağlandığında gönderilerinizin erişim, beğeni ve yorum metrikleri bu ekranda gösterilecek."
        />
      </div>
    </main>
  )
}
