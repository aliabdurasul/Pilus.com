'use client'

import * as React from 'react'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { WorkspaceForm } from '@/components/workspace/create-workspace-form'

export default function WorkspacePage() {
  const router = useRouter()
  const [workspaces, setWorkspaces] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showCreateForm, setShowCreateForm] = useState(false)

  const fetchWorkspaces = async () => {
    const { data, error } = await supabase
      .from('business_workspaces')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      setError(error.message)
    } else {
      setWorkspaces(data || [])
    }
    setLoading(false)
  }

  useEffect(() => {
    fetchWorkspaces()
  }, [])

  const handleCreate = async (data: {
    name: string
    sector: string
    description: string
    brand_name: string
    brand_color: string
    brand_voice: string
  }) => {
    setLoading(true)
    setError('')

    try {
      const { data: newWorkspace, error: createError } = await supabase
        .from('business_workspaces')
        .insert(data)
        .select()
        .single()

      if (createError) throw createError

      setWorkspaces([newWorkspace, ...workspaces])
      setShowCreateForm(false)
      router.push('/dashboard/workspace')
    } catch (err: any) {
      setError(err.message || 'Bir hata oluştu.')
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-slate-50/90 backdrop-blur-md sticky top-0 z-40">
        <div className="flex items-center justify-between px-4 sm:px-6 lg:px-8 h-16">
          <div className="flex items-center gap-2">
            <span className="text-slate-900 font-bold text-lg tracking-tight">
              Pilus
            </span>
            <span className="text-slate-600 text-sm font-normal ml-1">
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
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-2xl font-bold text-slate-900">
              İşletme Yönetimi
            </h1>
            <Button variant="primary" className="w-full" onClick={() => setShowCreateForm(true)}>
              Yeni İşletme Oluştur
            </Button>
          </div>

          {workspaces.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mb-4">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                  <rect x="7" y="7" width="10" height="10" rx="4" ry="4" />
                </svg>
              </div>
              <h3 className="text-lg font-bold text-slate-900">Henüz İşletme Yok</h3>
              <p className="text-sm text-slate-600">İlk işletmenizi oluşturun.</p>
              <Button variant="primary" className="mt-4 w-full" onClick={() => setShowCreateForm(true)}>
                Yeni İşletme Oluştur
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {workspaces.map((workspace) => (
                <Card key={workspace.id} className="hover:border-brand-primary/50 hover:shadow-md transition-colors cursor-pointer" onClick={() => router.push(`/dashboard/workspace/${workspace.id}`)}>
                  <div className="p-6 flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-lg bg-slate-100 flex items-center justify-center">
                          {workspace.logo_url ? (
                            <img src={workspace.logo_url} alt="Logo" className="w-8 h-8 rounded-md object-cover" />
                          ) : (
                            <span className="text-slate-600 text-sm font-medium">{workspace.name.charAt(0)}</span>
                          )}
                        </div>
                        <div>
                          <h3 className="text-lg font-bold text-slate-900">{workspace.name}</h3>
                          <p className="text-sm text-slate-600">{workspace.sector}</p>
                        </div>
                      </div>
                      <Badge variant="secondary" className="text-xs">
                        {workspace.brand_voice}
                      </Badge>
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed">{workspace.description}</p>
                    <div className="mt-4 flex items-center justify-between">
                      <span className="text-xs text-slate-500">
                        {new Date(workspace.created_at).toLocaleDateString('tr-TR')}
                      </span>
                      <Button variant="ghost" size="sm" onClick={() => router.push(`/dashboard/workspace/${workspace.id}`)}>
                        Düzenle
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>

      {showCreateForm && (
        <div className="fixed inset-0 z-50 bg-slate-900/90 backdrop-blur-sm flex items-center justify-center p-4">
          <WorkspaceForm onCreate={handleCreate} />
        </div>
      )}
    </div>
  )
}