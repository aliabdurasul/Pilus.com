'use client'

// Screen 3 — Channels. Instagram is the first connectable channel. There is
// no OAuth flow yet: the connect button stays disabled with a visible
// explanation, and no account, token or connection state is ever faked.

import { Button } from '@/components/ui/button'
import { DashboardHeader } from '@/components/dashboard/dashboard-header'
import { InfoIcon, InstagramIcon } from '@/components/dashboard/icons'

export default function ChannelsPage() {
  return (
    <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mx-auto max-w-3xl">
        <DashboardHeader
          title="Kanallar"
          description="İşletmenizin sosyal medya hesaplarını buradan bağlayın."
        />

        {/* Instagram bağlantı kartı */}
        <section aria-label="Bağlı kanallar">
          <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-soft text-brand-primary">
                  <InstagramIcon size={22} />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-text-primary">Instagram</h2>
                    <span className="inline-flex items-center rounded-full border border-border px-2 py-0.5 text-xs font-semibold text-text-muted">
                      Bağlı değil
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-text-secondary">
                    İşletmenizin Instagram hesabını PILUS&apos;a bağlayın.
                  </p>
                </div>
              </div>

              <div className="shrink-0 sm:pl-16">
                <Button
                  variant="primary"
                  disabled
                  aria-describedby="instagram-connect-note"
                  title="Instagram bağlantısı henüz kullanıma açılmadı."
                  className="w-full sm:w-auto"
                >
                  Bağlan
                </Button>
              </div>
            </div>
          </div>

          {/* Neden bağlanılamıyor — açık açıklama. */}
          <div
            id="instagram-connect-note"
            className="mt-4 flex items-start gap-3 rounded-xl border border-border bg-surface p-4"
          >
            <InfoIcon size={18} className="mt-0.5 shrink-0 text-text-muted" />
            <p className="text-sm text-text-secondary">
              Instagram bağlantısı henüz kullanıma açılmadı. Hesabınızı güvenle
              bağlayabilmeniz için bu özellik üzerinde çalışıyoruz; açıldığında
              buradan bağlanabileceksiniz.
            </p>
          </div>

          <p className="mt-4 text-xs text-text-muted">
            Diğer kanallar yakında eklenecek.
          </p>
        </section>
      </div>
    </main>
  )
}
