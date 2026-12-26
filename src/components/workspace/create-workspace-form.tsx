'use client'

import * as React from 'react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card } from '@/components/ui/card'
import { useLocale } from '@/lib/i18n-context'

interface WorkspaceFormProps {
  onCreate: (data: {
    name: string
    sector: string
    description: string
    brand_name: string
    brand_color: string
    brand_voice: string
  }) => void
  /** Optional prefill when editing an existing workspace (backward compatible). */
  initialData?: {
    name?: string
    sector?: string
    description?: string | null
    brand_name?: string | null
    brand_color?: string | null
    brand_voice?: string | null
  }
  /** Optional label overrides (e.g. "Kaydet" when editing). */
  submitLabel?: string
  loadingLabel?: string
  /** Render only the fields (no Card/title) — for use inside a Modal. */
  bare?: boolean
}

export function WorkspaceForm({ onCreate, initialData, submitLabel, loadingLabel, bare = false }: WorkspaceFormProps) {
  const { translate } = useLocale()
  const [name, setName] = useState(initialData?.name ?? '')
  const [sector, setSector] = useState(initialData?.sector ?? '')
  const [description, setDescription] = useState(initialData?.description ?? '')
  const [brandName, setBrandName] = useState(initialData?.brand_name ?? '')
  const [brandColor, setBrandColor] = useState(initialData?.brand_color ?? '#E8503A')
  const [brandVoice, setBrandVoice] = useState(initialData?.brand_voice ?? 'friendly')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const sectors = [
    { value: 'restaurant', label: 'Restaurant' },
    { value: 'cafe', label: 'Café' },
    { value: 'retail', label: 'Retail' },
    { value: 'beauty', label: 'Beauty & Wellness' },
    { value: 'service', label: 'Service' },
    { value: 'other', label: 'Other' },
  ]

  const brandVoices = [
    { value: 'friendly', label: 'Friendly' },
    { value: 'professional', label: 'Professional' },
    { value: 'playful', label: 'Playful' },
    { value: 'premium', label: 'Premium' },
  ]

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      await onCreate({
        name,
        sector,
        description,
        brand_name: brandName || name,
        brand_color: brandColor,
        brand_voice: brandVoice,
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
          <Label>{translate('workspace.name')}</Label>
          <Input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="My Restaurant"
          />

          <Label>{translate('workspace.sector')}</Label>
          <select
            value={sector}
            onChange={(e) => setSector(e.target.value)}
            className="w-full rounded-md border border-border-default bg-bg-primary text-text-primary h-10 px-3 text-sm max-sm:h-11 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            <option value="">Select sector</option>
            {sectors.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-4">
          <Label>{translate('workspace.description')}</Label>
          <Input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe your business"
          />
        </div>

        <div className="space-y-4">
          <Label>{translate('workspace.brandName')}</Label>
          <Input
            required
            value={brandName}
            onChange={(e) => setBrandName(e.target.value)}
            placeholder="My Restaurant"
          />
        </div>

        <div className="space-y-4">
          <Label>{translate('workspace.brandColor')}</Label>
          <div className="flex flex-wrap gap-2">
            {['#E8503A', '#3A7D6B', '#E86C5A', '#3A7ABF', '#4A5568', '#F4D03F'].map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => setBrandColor(color)}
                aria-label={`Marka rengi ${color}`}
                aria-pressed={brandColor === color}
                className={`w-9 h-9 max-sm:w-10 max-sm:h-10 rounded-full border border-border-default transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-offset-2 ${brandColor === color ? 'ring-2 ring-border-focus ring-offset-2' : ''}`}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <Label>{translate('workspace.brandVoice')}</Label>
          <select
            value={brandVoice}
            onChange={(e) => setBrandVoice(e.target.value)}
            className="w-full rounded-md border border-border-default bg-bg-primary text-text-primary h-10 px-3 text-sm max-sm:h-11 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            {brandVoices.map((v) => (
              <option key={v.value} value={v.value}>
                {v.label}
              </option>
            ))}
          </select>
        </div>

        {error && (
          <div className="rounded-lg border border-brand-accent bg-brand-accent/10 px-4 py-3 text-color-error-strong text-sm">
            {error}
          </div>
        )}

        <Button
          type="submit"
          variant="primary"
          className="w-full"
          loading={loading}
          disabled={!name || !sector}
        >
          {loading ? (loadingLabel ?? translate('workspace.creating')) : (submitLabel ?? translate('workspace.create'))}
        </Button>
      </form>
  )

  if (bare) {
    return form
  }

  return (
    <Card className="p-6 w-full max-w-md">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-text-primary">{translate('workspace.workspace')}</h2>
      </div>
      {form}
    </Card>
  )
}

export default WorkspaceForm
