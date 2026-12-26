'use client'

import * as React from 'react'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { WorkspaceForm } from '@/components/workspace/create-workspace-form'

type WorkspaceRow = {
  id: string
  name: string
  sector: string
  description: string | null
  brand_name: string | null
  brand_color: string | null
  brand_voice: string | null
  logo_url: string | null
  created_at: string
  updated_at: string
}

export default function WorkspaceDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter()
  const [workspace, setWorkspace] = useState<WorkspaceRow | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [saveNotice, setSaveNotice] = useState('')
  const [logoUploading, setLogoUploading] = useState(false)
  const [logoError, setLogoError] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let mounted = true

    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser()

      if (!mounted) return
      if (!user) {
        router.push('/login')
        return
      }

      // Ownership: user_id filter + RLS both restrict access to the owner.
      // Any other user's id (or an invalid id) yields no rows → safe 404 state.
      const { data, error } = await supabase
        .from('business_workspaces')
        .select('*')
        .eq('id', params.id)
        .eq('user_id', user.id)
        .single()

      if (!mounted) return
      if (error || !data) {
        setNotFound(true)
        setLoading(false)
        return
      }
      setWorkspace(data)
      setLoading(false)
    }

    load()

    return () => {
      mounted = false
    }
  }, [params.id, router])

  const handleSave = async (values: {
    name: string
    sector: string
    description: string
    brand_name: string
    brand_color: string
    brand_voice: string
  }) => {
    setSaveNotice('')

    const res = await fetch(`/api/workspaces/${params.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    })
    const body = await res.json().catch(() => null)

    if (!res.ok) {
      throw new Error(body?.error || 'Değişiklikler kaydedilemedi.')
    }

    setWorkspace(body.workspace)
    setSaveNotice('Değişiklikler kaydedildi.')
  }

  const handleLogoUpload = async (file: File) => {
    setLogoError('')
    setLogoUploading(true)
    try {
      const formData = new FormData()
      formData.append('logo', file)

      const res = await fetch(`/api/workspaces/${params.id}/logo`, {
        method: 'POST',
        body: formData,
      })
      const body = await res.json().catch(() => null)

      if (!res.ok) {
        throw new Error(body?.error || 'Logo yüklenemedi.')
      }

      setWorkspace((prev) => (prev ? { ...prev, logo_url: body.logoUrl } : prev))
    } catch (err: any) {
      setLogoError(err.message || 'Logo yüklenemedi.')
    } finally {
      setLogoUploading(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col bg-bg-primary text-text-primary">
        <div className="flex-1 flex items-center justify-center px-4">
          <div className="h-8 w-8 rounded-full bg-brand-secondary flex items-center justify-center">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 12a9 9 0 0 1-9 9 9 9 0 0 1-9-9 9 9 0 0 1 9-9 9 9 0 0 1 9 9z"></path>
              <circle cx="12" cy="12" r="3"></circle>
            </svg>
          </div>
        </div>
      </div>
    )
  }

  if (notFound || !workspace) {
    return (
      <div className="flex min-h-screen flex-col bg-bg-primary text-text-primary">
        <main className="flex-1 flex items-center justify-center px-4 py-8">
          <Card className="p-8 max-w-md w-full text-center">
            <h1 className="text-xl font-bold text-text-primary mb-2">İşletme bulunamadı</h1>
            <p className="text-sm text-text-secondary mb-6">
              Bu işletme mevcut değil veya hesabınıza ait değil.
            </p>
            <Button variant="secondary" className="w-full" onClick={() => router.push('/dashboard/workspace')}>
              İşletmelere Dön
            </Button>
          </Card>
        </main>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col bg-bg-primary text-text-primary">
      <header className="border-b border-border bg-bg-primary/90 backdrop-blur-md sticky top-0 z-40">
        <div className="flex items-center justify-between px-4 sm:px-6 lg:px-8 h-16">
          <div className="flex items-center gap-2">
            <span className="text-text-primary font-bold text-lg tracking-tight">Pilus</span>
            <span className="text-text-secondary text-sm font-normal ml-1">.ai</span>
          </div>
          <Button variant="ghost" size="sm" onClick={() => router.push('/dashboard/workspace')}>
            Geri
          </Button>
        </div>
      </header>

      <main className="flex-1 px-4 sm:px-6 lg:px-8 py-8">
        <div className="max-w-2xl mx-auto space-y-6">
          <a href="/dashboard/workspace" className="text-sm text-text-secondary hover:text-text-primary inline-block">
            ← İşletmelere Dön
          </a>

          <Card className="p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-lg bg-bg-tertiary flex items-center justify-center overflow-hidden">
                  {workspace.logo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={workspace.logo_url} alt={`${workspace.name} logosu`} className="w-16 h-16 object-cover" />
                  ) : (
                    <span className="text-2xl font-bold text-text-muted">{workspace.name.charAt(0)}</span>
                  )}
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-text-primary">{workspace.name}</h1>
                  <p className="text-sm text-text-secondary">{workspace.sector}</p>
                </div>
              </div>
              <div className="flex flex-col items-end gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) handleLogoUpload(file)
                  }}
                />
                <Button variant="secondary" size="sm" loading={logoUploading} onClick={() => fileInputRef.current?.click()}>
                  Logo Yükle
                </Button>
                <span className="text-xs text-text-muted">PNG, JPEG, WebP, GIF · 5 MB</span>
              </div>
            </div>

            {logoError && (
              <p className="text-sm text-color-error-strong mb-4" role="alert">
                {logoError}
              </p>
            )}

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-lg border border-border bg-bg-secondary">
                <span className="text-xs text-text-muted block mb-1">Marka Adı</span>
                <span className="text-sm font-medium text-text-primary">{workspace.brand_name || workspace.name}</span>
              </div>
              <div className="p-4 rounded-lg border border-border bg-bg-secondary">
                <span className="text-xs text-text-muted block mb-1">Marka Tonu</span>
                <span className="text-sm font-medium text-text-primary">{workspace.brand_voice || '—'}</span>
              </div>
              <div className="p-4 rounded-lg border border-border bg-bg-secondary">
                <span className="text-xs text-text-muted block mb-1">Ana Renk</span>
                <span className="flex items-center gap-2">
                  <span
                    className="w-4 h-4 rounded border border-border-default inline-block"
                    style={{ backgroundColor: workspace.brand_color || '#E8503A' }}
                  />
                  <span className="text-sm font-medium text-text-primary">{workspace.brand_color || '—'}</span>
                </span>
              </div>
              <div className="p-4 rounded-lg border border-border bg-bg-secondary">
                <span className="text-xs text-text-muted block mb-1">Oluşturulma</span>
                <span className="text-sm font-medium text-text-primary">
                  {new Date(workspace.created_at).toLocaleDateString('tr-TR')}
                </span>
              </div>
              <div className="p-4 rounded-lg border border-border bg-bg-secondary sm:col-span-2">
                <span className="text-xs text-text-muted block mb-1">Açıklama</span>
                <span className="text-sm text-text-primary">{workspace.description || '—'}</span>
              </div>
              <div className="p-4 rounded-lg border border-border bg-bg-secondary sm:col-span-2">
                <span className="text-xs text-text-muted block mb-1">Son Güncelleme</span>
                <span className="text-sm font-medium text-text-primary">
                  {new Date(workspace.updated_at).toLocaleString('tr-TR')}
                </span>
              </div>
            </div>
          </Card>

          {saveNotice && (
            <p className="text-sm text-color-success" role="status">
              ✓ {saveNotice}
            </p>
          )}

          <div>
            <h2 className="text-lg font-bold text-text-primary mb-4">Düzenle</h2>
            <WorkspaceForm
              initialData={workspace}
              submitLabel="Kaydet"
              loadingLabel="Kaydediliyor…"
              onCreate={handleSave}
            />
          </div>
        </div>
      </main>
    </div>
  )
}
