'use client'

import * as React from 'react'
import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Modal } from '@/components/ui/modal'
import { CatalogForm, type CatalogFormValues, type CatalogItem } from '@/components/catalog/catalog-form'

const TYPE_LABELS: Record<string, string> = {
  product: 'Ürün',
  service: 'Hizmet',
}

function formatPrice(item: CatalogItem): string {
  if (item.price === null || item.price === undefined || item.price === '') return '—'
  const value = Number(item.price)
  if (!Number.isFinite(value)) return '—'
  try {
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: item.currency,
    }).format(value)
  } catch {
    return `${value} ${item.currency}`
  }
}

export default function CatalogPage() {
  const router = useRouter()
  const [items, setItems] = useState<CatalogItem[]>([])
  const [hasWorkspace, setHasWorkspace] = useState(true)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [editingItem, setEditingItem] = useState<CatalogItem | null>(null)
  const [deletingItem, setDeletingItem] = useState<CatalogItem | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  const loadItems = useCallback(async () => {
    setError('')

    const res = await fetch('/api/catalog')
    const body = await res.json().catch(() => null)

    if (!res.ok) {
      setError(body?.error || 'Katalog yüklenemedi. Lütfen tekrar deneyin.')
      return
    }

    setItems(Array.isArray(body?.items) ? body.items : [])
  }, [])

  useEffect(() => {
    let mounted = true

    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser()

      if (!mounted) return
      if (!user) {
        router.push('/login')
        return
      }

      // One user = one workspace: a missing workspace means there is no catalog yet.
      const { data: workspaces } = await supabase
        .from('business_workspaces')
        .select('id')
        .limit(1)

      if (!mounted) return
      setHasWorkspace(!!workspaces && workspaces.length > 0)

      await loadItems()
      if (mounted) setLoading(false)
    }

    init()

    return () => {
      mounted = false
    }
  }, [loadItems, router])

  const handleCreate = async (values: CatalogFormValues) => {
    const res = await fetch('/api/catalog', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    })
    const body = await res.json().catch(() => null)

    if (!res.ok) {
      throw new Error(body?.error || 'Kayıt eklenemedi. Lütfen tekrar deneyin.')
    }

    setItems((prev) => [body.item, ...prev])
    setShowCreateForm(false)
  }

  const handleUpdate = async (values: CatalogFormValues) => {
    if (!editingItem) return

    const res = await fetch(`/api/catalog/${editingItem.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    })
    const body = await res.json().catch(() => null)

    if (!res.ok) {
      throw new Error(body?.error || 'Kayıt güncellenemedi. Lütfen tekrar deneyin.')
    }

    setItems((prev) => prev.map((item) => (item.id === body.item.id ? body.item : item)))
    setEditingItem(null)
  }

  const handleToggle = async (item: CatalogItem) => {
    setDeleteError('')

    const res = await fetch(`/api/catalog/${item.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_active: !item.is_active }),
    })
    const body = await res.json().catch(() => null)

    if (!res.ok) {
      setDeleteError(body?.error || 'Durum değiştirilemedi. Lütfen tekrar deneyin.')
      return
    }

    setItems((prev) => prev.map((prevItem) => (prevItem.id === body.item.id ? body.item : prevItem)))
  }

  const handleDeleteConfirm = async () => {
    if (!deletingItem) return
    setDeleting(true)
    setDeleteError('')

    const res = await fetch(`/api/catalog/${deletingItem.id}`, { method: 'DELETE' })
    const body = await res.json().catch(() => null)

    if (!res.ok) {
      setDeleteError(body?.error || 'Kayıt silinemedi. Lütfen tekrar deneyin.')
      setDeleting(false)
      return
    }

    setItems((prev) => prev.filter((item) => item.id !== deletingItem.id))
    setDeletingItem(null)
    setDeleting(false)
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

  return (
    <div className="flex min-h-screen flex-col bg-bg-primary text-text-primary">
      <header className="border-b border-border bg-bg-primary/90 backdrop-blur-md sticky top-0 z-40">
        <div className="flex items-center justify-between px-4 sm:px-6 lg:px-8 h-16">
          <div className="flex items-center gap-2">
            <span className="text-text-primary font-bold text-lg tracking-tight">
              Pilus
            </span>
            <span className="text-text-secondary text-sm font-normal ml-1">
              .ai
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => router.push('/dashboard')}>
              Geri
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 px-4 sm:px-6 lg:px-8 py-8">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-text-primary">
                Ürünler ve Hizmetler
              </h1>
              <p className="text-sm text-text-secondary">
                İçeriklerinizde kullanılacak kataloğunuzu yönetin.
              </p>
            </div>
            {hasWorkspace && (
              <Button variant="primary" className="w-full sm:w-auto whitespace-nowrap" onClick={() => setShowCreateForm(true)}>
                Yeni Ekle
              </Button>
            )}
          </div>

          {!hasWorkspace ? (
            <Card className="p-8 max-w-md text-center mx-auto">
              <h2 className="text-lg font-bold text-text-primary mb-2">Önce işletmenizi oluşturun</h2>
              <p className="text-sm text-text-secondary mb-6">
                Ürün ve hizmetleriniz işletmenize bağlıdır. Kataloğu kullanmak için önce bir işletme oluşturun.
              </p>
              <Button variant="primary" className="w-full" onClick={() => router.push('/dashboard/workspace')}>
                İşletme Oluştur
              </Button>
            </Card>
          ) : error ? (
            <Card className="p-8 max-w-md text-center mx-auto">
              <h2 className="text-lg font-bold text-text-primary mb-2">Katalog yüklenemedi</h2>
              <p className="text-sm text-text-secondary mb-6" role="alert">{error}</p>
              <Button variant="secondary" className="w-full" onClick={loadItems}>
                Tekrar Dene
              </Button>
            </Card>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="w-16 h-16 rounded-full bg-bg-tertiary flex items-center justify-center text-text-muted mb-4">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path>
                  <polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline>
                  <line x1="12" y1="22.08" x2="12" y2="12"></line>
                </svg>
              </div>
              <h3 className="text-lg font-bold text-text-primary">Henüz ürün veya hizmet yok</h3>
              <p className="text-sm text-text-secondary">İlk kaydınızı ekleyin; içerikleriniz bunları kullanacak.</p>
              <Button variant="primary" className="mt-4 w-full sm:w-auto" onClick={() => setShowCreateForm(true)}>
                Yeni Ekle
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {items.map((item) => (
                <Card key={item.id} padding="none" className="flex flex-col">
                  <div className="p-6 flex flex-col gap-3 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-base font-bold text-text-primary truncate">{item.name}</h3>
                        <p className="text-sm text-text-secondary mt-1 line-clamp-2">
                          {item.description || '—'}
                        </p>
                      </div>
                      <Badge variant={item.type === 'product' ? 'info' : 'secondary'} className="shrink-0">
                        {TYPE_LABELS[item.type] ?? item.type}
                      </Badge>
                    </div>

                    <div className="mt-auto flex items-center justify-between">
                      <span className="text-sm font-semibold text-text-primary">{formatPrice(item)}</span>
                      <Badge variant={item.is_active ? 'success' : 'default'}>
                        {item.is_active ? 'Aktif' : 'Pasif'}
                      </Badge>
                    </div>
                  </div>

                  <div className="border-t border-border px-4 py-3 flex items-center justify-between gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleToggle(item)}
                      aria-pressed={item.is_active}
                    >
                      {item.is_active ? 'Pasife Çevir' : 'Aktife Çevir'}
                    </Button>
                    <div className="flex items-center gap-2">
                      <Button variant="secondary" size="sm" onClick={() => setEditingItem(item)}>
                        Düzenle
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setDeleteError('')
                          setDeletingItem(item)
                        }}
                      >
                        Sil
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>

      <Modal
        open={showCreateForm}
        onClose={() => setShowCreateForm(false)}
        title="Yeni Kayıt Ekle"
        description="Ürün veya hizmet bilgilerini girin, daha sonra düzenleyebilirsiniz."
        size="md"
      >
        <CatalogForm bare onSubmit={handleCreate} submitLabel="Ekle" loadingLabel="Ekleniyor…" />
      </Modal>

      <Modal
        open={!!editingItem}
        onClose={() => setEditingItem(null)}
        title="Kaydı Düzenle"
        size="md"
      >
        <CatalogForm bare initialItem={editingItem} onSubmit={handleUpdate} submitLabel="Kaydet" loadingLabel="Kaydediliyor…" />
      </Modal>

      <Modal
        open={!!deletingItem}
        onClose={() => setDeletingItem(null)}
        title="Kaydı Sil"
        description={`"${deletingItem?.name}" kalıcı olarak silinecek. Bu işlem geri alınamaz.`}
        size="sm"
      >
        {deleteError && (
          <p className="text-sm text-color-error-strong mb-4" role="alert">
            {deleteError}
          </p>
        )}
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setDeletingItem(null)}>
            Vazgeç
          </Button>
          <Button variant="destructive" loading={deleting} onClick={handleDeleteConfirm}>
            Sil
          </Button>
        </div>
      </Modal>
    </div>
  )
}
