'use client'

// Agent message composer. There is no AI backend yet, so sending and media
// attachment stay disabled with a visible explanation instead of producing
// fake responses. Example requests only fill the input (local state) — they
// never trigger an answer.

import * as React from 'react'
import { Button } from '@/components/ui/button'
import { ImagePlusIcon, InfoIcon, SendIcon } from './icons'

const EXAMPLE_REQUESTS = [
  'Yeni ürünüm için Instagram gönderisi hazırla.',
  'Bu fotoğraf için açıklama yaz.',
  'Hafta sonu kampanyamı duyur.',
]

export function AgentComposer() {
  const [value, setValue] = React.useState('')

  // AI bağlantısı olmadığı için gönderim henüz mümkün değil.
  const canSend = false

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

        <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-3">
          {/* Medya ekleme — upload sistemi henüz yok, kontrol devre dışı. */}
          <button
            type="button"
            disabled
            aria-disabled="true"
            title="Fotoğraf/video ekleme, medya özelliği kullanıma açıldığında aktif olacak."
            className="inline-flex h-9 cursor-not-allowed items-center gap-2 rounded-lg bg-bg-secondary px-3 text-sm font-medium text-text-muted"
          >
            <ImagePlusIcon size={16} />
            Fotoğraf / Video
          </button>

          {/* Gönderim — AI backend bağlanana kadar devre dışı. */}
          <Button
            variant="primary"
            size="sm"
            disabled={!canSend}
            title="AI bağlantısı aktif olduğunda gönderim açılacak."
          >
            Gönder
            <SendIcon size={15} />
          </Button>
        </div>
      </div>

      {/* Neden devre dışı olduğu açıkça belirtilir. */}
      <p className="mt-3 flex items-start gap-2 text-xs text-text-secondary">
        <InfoIcon size={14} className="mt-0.5 shrink-0 text-text-muted" />
        AI bağlantısı henüz aktif değil. Mesaj gönderme ve fotoğraf/video ekleme,
        bu özellikler kullanıma açıldığında buradan çalışacak.
      </p>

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
