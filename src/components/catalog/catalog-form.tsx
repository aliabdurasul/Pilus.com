'use client'

import * as React from 'react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card } from '@/components/ui/card'

export type CatalogItem = {
  id: string
  type: string
  name: string
  description: string | null
  price: number | string | null
  currency: string
  is_active: boolean
  sort_order: number
  created_at: string
  updated_at: string
}

export type CatalogFormValues = {
  type: string
  name: string
  description: string | null
  price: number | null
  currency: string
  is_active: boolean
}

interface CatalogFormProps {
  onSubmit: (values: CatalogFormValues) => Promise<void>
  /** Optional prefill when editing an existing item. */
  initialItem?: CatalogItem | null
  submitLabel?: string
  loadingLabel?: string
  /** Render only the fields (no Card/title) — for use inside a Modal. */
  bare?: boolean
}

const ITEM_TYPES = [
  { value: 'product', label: 'Ürün' },
  { value: 'service', label: 'Hizmet' },
]

const CURRENCIES = ['TRY', 'USD', 'EUR', 'GBP']

const SELECT_CLASS =
  'w-full rounded-md border border-border-default bg-bg-primary text-text-primary h-10 px-3 text-sm max-sm:h-11 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus'

export function CatalogForm({
  onSubmit,
  initialItem,
  submitLabel,
  loadingLabel,
  bare = false,
}: CatalogFormProps) {
  const [type, setType] = useState(initialItem?.type ?? 'product')
  const [name, setName] = useState(initialItem?.name ?? '')
  const [description, setDescription] = useState(initialItem?.description ?? '')
  const [price, setPrice] = useState(
    initialItem?.price === null || initialItem?.price === undefined || initialItem?.price === ''
      ? ''
      : String(initialItem.price)
  )
  const [currency, setCurrency] = useState(initialItem?.currency ?? 'TRY')
  const [isActive, setIsActive] = useState(initialItem?.is_active ?? true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    const trimmedName = name.trim()
    if (trimmedName.length === 0) {
      setError('Ad boş bırakılamaz.')
      return
    }

    let priceValue: number | null = null
    const rawPrice = price.trim().replace(',', '.')
    if (rawPrice !== '') {
      const parsed = Number(rawPrice)
      if (!Number.isFinite(parsed)) {
        setError('Fiyat geçerli bir sayı olmalıdır.')
        return
      }
      if (parsed < 0) {
        setError('Fiyat negatif olamaz.')
        return
      }
      priceValue = parsed
    }

    const trimmedDescription = description.trim()

    setLoading(true)
    try {
      await onSubmit({
        type,
        name: trimmedName,
        description: trimmedDescription === '' ? null : trimmedDescription,
        price: priceValue,
        currency,
        is_active: isActive,
      })
    } catch (err: any) {
      setError(err.message || 'Bir hata oluştu.')
    } finally {
      setLoading(false)
    }
  }

  const form = (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-4">
        <Label>Tür</Label>
        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className={SELECT_CLASS}
          aria-label="Kayıt türü"
        >
          {ITEM_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>

        <Input
          label="Ad"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={120}
          placeholder="Örn. Filtre Kahve"
        />

        <Input
          label="Açıklama"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={1000}
          placeholder="Kısa açıklama (isteğe bağlı)"
        />

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Fiyat"
            type="text"
            inputMode="decimal"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="Örn. 149,90"
            hint="Boş bırakılabilir"
          />
          <div className="space-y-1">
            <Label htmlFor="catalog-currency">Para Birimi</Label>
            <select
              id="catalog-currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className={SELECT_CLASS}
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 rounded border-border-default accent-brand-primary"
          />
          <span className="text-sm text-text-primary">Aktif</span>
        </label>
      </div>

      {error && (
        <div
          className="rounded-lg border border-brand-accent bg-brand-accent/10 px-4 py-3 text-color-error-strong text-sm"
          role="alert"
        >
          {error}
        </div>
      )}

      <Button
        type="submit"
        variant="primary"
        className="w-full"
        loading={loading}
        disabled={!name.trim()}
      >
        {loading ? (loadingLabel ?? 'Kaydediliyor…') : (submitLabel ?? 'Kaydet')}
      </Button>
    </form>
  )

  if (bare) {
    return form
  }

  return (
    <Card className="p-6 w-full max-w-md">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-text-primary">Ürün / Hizmet</h2>
      </div>
      {form}
    </Card>
  )
}

export default CatalogForm
