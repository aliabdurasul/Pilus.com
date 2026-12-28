'use client'

// Performance: honest placeholder — real analytics require connected
// Instagram publishing, which is a future phase. No sample data is faked.

import { DashboardHeader } from '@/components/dashboard/dashboard-header'
import { InfoIcon } from '@/components/dashboard/icons'

export default function PerformancePage() {
  return (
    <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mx-auto max-w-3xl">
        <DashboardHeader
          title="Performans"
          description="İçeriklerinizin erişim ve etkileşim metrikleri."
        />
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-surface px-5 py-10 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-soft text-brand-primary">
            <InfoIcon size={20} />
          </div>
          <p className="mt-3 text-sm font-medium text-text-primary">Performans verileri yakında</p>
          <p className="mt-1 max-w-sm text-xs text-text-secondary">
            Instagram hesabınız bağlandığında gönderilerinizin erişim, beğeni ve
            yorum metrikleri bu ekranda gösterilecek.
          </p>
        </div>
      </div>
    </main>
  )
}
