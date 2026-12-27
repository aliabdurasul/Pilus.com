import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { getAiGenerationLimits, getAiTextConfig } from '@/lib/ai/config'
import {
  canRetryJob,
  findJobWithAssets,
  runGenerationJob,
  updateJobStatus,
  type GenerationJobRow,
} from '@/lib/ai/generation-service'

function createSupabaseClient() {
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookies().get(name)?.value
        },
      },
    }
  )
}

// POST /api/ai/generations/[id]/retry
// Reruns a FAILED job (attempt + 1, bounded by AI_MAX_ATTEMPTS). Completed
// jobs are never rerun — retries can't create uncontrolled provider cost.
export async function POST(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const supabase = createSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Bu işlem için giriş yapmalısınız.' }, { status: 401 })
  }

  const limits = getAiGenerationLimits()
  const found = await findJobWithAssets(supabase, user.id, params.id)
  if (!found) {
    return NextResponse.json({ error: 'İşlem bulunamadı veya bu işleme erişim izniniz yok.' }, { status: 404 })
  }

  const job = found.job as GenerationJobRow
  if (!canRetryJob(job, limits.maxAttempts)) {
    return NextResponse.json(
      {
        error:
          job.status !== 'failed'
            ? 'Yalnızca başarısız işlemler yeniden denenebilir.'
            : `Bu işlem için yeniden deneme limitine ulaşıldı (${limits.maxAttempts}).`,
      },
      { status: 409 }
    )
  }

  let textConfig
  try {
    textConfig = getAiTextConfig()
  } catch (error) {
    console.error('[ai] provider not configured:', error)
    return NextResponse.json(
      { error: 'AI servisi şu anda kullanılamıyor. Lütfen daha sonra tekrar deneyin.' },
      { status: 503 }
    )
  }

  await updateJobStatus(supabase, job.id, {
    status: 'pending',
    attempt: job.attempt + 1,
    error_code: null,
    error_message: null,
    started_at: null,
    completed_at: null,
  })

  const refreshed = await findJobWithAssets(supabase, user.id, job.id)
  if (!refreshed) {
    return NextResponse.json({ error: 'İşlem bulunamadı.' }, { status: 404 })
  }

  const outcome = await runGenerationJob(supabase, refreshed.job, textConfig)
  return NextResponse.json({ job: outcome.job, asset: outcome.asset, error: outcome.error ?? null })
}
