import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { STALE_PROCESSING_MS, findJobWithAssets, isProcessingStale, updateJobStatus } from '@/lib/ai/generation-service'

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

// GET /api/ai/generations/[id] — job status + generated assets.
// Lazily reaps jobs stuck in 'processing' beyond their time budget.
export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const supabase = createSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Bu işlem için giriş yapmalısınız.' }, { status: 401 })
  }

  let found = await findJobWithAssets(supabase, user.id, params.id)
  if (!found) {
    return NextResponse.json({ error: 'İşlem bulunamadı veya bu işleme erişim izniniz yok.' }, { status: 404 })
  }

  if (isProcessingStale(found.job, Date.now(), STALE_PROCESSING_MS)) {
    await updateJobStatus(supabase, found.job.id, {
      status: 'failed',
      completed_at: new Date().toISOString(),
      error_code: 'timeout',
      error_message: 'İşlem beklenen sürede tamamlanmadı. Lütfen tekrar deneyin.',
    })
    found = (await findJobWithAssets(supabase, user.id, params.id)) ?? found
  }

  return NextResponse.json({ job: found.job, assets: found.assets })
}
