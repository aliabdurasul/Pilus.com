'use client'

// Screen 1 — Agent: the task-based marketing workspace. Fixed-height layout:
// scrollable top (AI recommendations + request/result history) and a sticky
// bottom composer. Business context is applied server-side; no BI summary
// card is rendered here (it lives with the workspace management screen).

import { useCallback, useEffect, useState } from 'react'
import { DashboardHeader } from '@/components/dashboard/dashboard-header'
import { AgentWorkspace } from '@/components/dashboard/agent-workspace'
import { RecommendationsSection, type RecommendationItem } from '@/components/dashboard/recommendations'
import { supabase } from '@/lib/supabase/client'

export default function AgentPage() {
  const [workspaceId, setWorkspaceId] = useState<string | null>(null)

  const [recommendations, setRecommendations] = useState<RecommendationItem[]>([])
  const [recommendationsLoading, setRecommendationsLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [recommendationError, setRecommendationError] = useState<string | null>(null)
  const [acceptedIds, setAcceptedIds] = useState<string[]>([])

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
      await loadRecommendations()
    }

    init()
    return () => {
      mounted = false
    }
  }, [loadRecommendations])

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
  }

  const handleDismiss = async (item: RecommendationItem) => {
    await fetch(`/api/ai/recommendations/${item.id}/dismiss`, { method: 'POST' }).catch(() => undefined)
  }

  return (
    <AgentWorkspace>
      <DashboardHeader
        title="Agent"
        description="İşletmeniz için pazarlama işlerini birlikte hazırlayalım."
      />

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
    </AgentWorkspace>
  )
}
