'use client'

// Screen 1 — Agent (main product screen): business summary, AI Marketing
// Brain recommendations, composer and recent content. The operator flow is
// task-based: recommendations become proposed tasks, the user approves them.

import { useCallback, useEffect, useState } from 'react'
import { DashboardHeader } from '@/components/dashboard/dashboard-header'
import { AgentComposer } from '@/components/dashboard/agent-composer'
import { BusinessSummaryCard, type BusinessSummaryData } from '@/components/dashboard/business-summary'
import { RecommendationsSection, type RecommendationItem } from '@/components/dashboard/recommendations'
import { supabase } from '@/lib/supabase/client'

export default function AgentPage() {
  const [summary, setSummary] = useState<BusinessSummaryData | null>(null)
  const [summaryLoading, setSummaryLoading] = useState(true)
  const [workspaceId, setWorkspaceId] = useState<string | null>(null)

  const [recommendations, setRecommendations] = useState<RecommendationItem[]>([])
  const [recommendationsLoading, setRecommendationsLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [recommendationError, setRecommendationError] = useState<string | null>(null)
  const [acceptedIds, setAcceptedIds] = useState<string[]>([])

  const loadSummary = useCallback(async () => {
    const res = await fetch('/api/business-profile')
    if (res.ok) {
      const body = await res.json().catch(() => null)
      setSummary(body?.summary ?? null)
    }
    setSummaryLoading(false)
  }, [])

  const loadRecommendations = useCallback(async () => {
    const res = await fetch('/api/ai/recommendations?limit=12')
    if (res.ok) {
      const body = await res.json().catch(() => null)
      setRecommendations(Array.isArray(body?.recommendations) ? body.recommendations : [])
    }
    setRecommendationsLoading(false)
  }, [])

  useEffect(() => {
    let mounted = true

    const init = async () => {
      // Resolve the active workspace for context-aware generation.
      const wsRes = await fetch('/api/workspaces')
      if (wsRes.ok && mounted) {
        const wsBody = await wsRes.json().catch(() => null)
        setWorkspaceId(wsBody?.workspaces?.[0]?.id ?? null)
      }

      await Promise.all([loadSummary(), loadRecommendations()])
    }

    init()
    return () => {
      mounted = false
    }
  }, [loadSummary, loadRecommendations])

  const handleGenerate = async () => {
    setGenerating(true)
    setRecommendationError(null)
    try {
      const res = await fetch('/api/ai/recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(workspaceId ? { workspaceId } : {}),
      })
      const body = await res.json().catch(() => null)
      if (!res.ok) {
        setRecommendationError(body?.error ?? 'Öneriler üretilemedi. Lütfen tekrar deneyin.')
        return
      }
      setRecommendations((prev) => [...(body?.recommendations ?? []), ...prev])
      await loadSummary()
    } catch {
      setRecommendationError('Öneriler üretilemedi. Lütfen tekrar deneyin.')
    } finally {
      setGenerating(false)
    }
  }

  const handleAccept = async (item: RecommendationItem) => {
    setRecommendationError(null)
    const res = await fetch(`/api/ai/recommendations/${item.id}/accept`, { method: 'POST' })
    const body = await res.json().catch(() => null)
    if (!res.ok) {
      setRecommendationError(body?.error ?? 'Görev oluşturulamadı.')
      return
    }
    setAcceptedIds((prev) => [...prev, item.id])
    await loadSummary()
  }

  const handleDismiss = async (item: RecommendationItem) => {
    await fetch(`/api/ai/recommendations/${item.id}/dismiss`, { method: 'POST' }).catch(() => undefined)
    void supabase // supabase client import retained for parity with other screens
  }

  return (
    <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mx-auto max-w-3xl">
        <DashboardHeader
          title="Agent"
          description="İşletmeniz için pazarlama işlerini birlikte hazırlayalım."
        />

        <BusinessSummaryCard data={summary} loading={summaryLoading} />

        <RecommendationsSection
          items={recommendations}
          loading={recommendationsLoading}
          generating={generating}
          error={recommendationError}
          acceptedIds={acceptedIds}
          onGenerate={handleGenerate}
          onAccept={(item) => void handleAccept(item)}
          onDismiss={(item) => void handleDismiss(item)}
        />

        <section aria-labelledby="composer-title" className="mt-8">
          <h2 id="composer-title" className="mb-3 text-lg font-bold text-text-primary">
            Kendi İsteğinizle Başlayın
          </h2>
          <AgentComposer />
        </section>
      </div>
    </main>
  )
}
