import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { buildBusinessContext } from '@/lib/ai/business-context'
import { buildTextConfigForModel } from '@/lib/ai/text-adapter'
import { selectModel } from '@/lib/ai/model-registry'
import { executeTaskContent } from '@/lib/ai/marketing-brain'
import { countJobsSince } from '@/lib/ai/generation-service'
import {
  canApprove,
  findTask,
  findTaskExecutions,
  insertGenerationJobForTask,
  insertGeneratedAssetForTask,
  sanitizeTaskError,
  taskPromptMetadata,
  updateTaskStatus,
} from '@/lib/ai/task-service'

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

// POST /api/ai/tasks/[id]/approve
// proposed → approved → processing → completed | failed (inline execution).
// The user's explicit approval is required before any content generation.
export async function POST(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const supabase = createSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Bu işlem için giriş yapmalısınız.' }, { status: 401 })
  }

  const task = await findTask(supabase, user.id, params.id)
  if (!task) {
    return NextResponse.json({ error: 'Görev bulunamadı veya size ait değil.' }, { status: 404 })
  }

  // proposed → approve+run; failed → task-level retry (re-execution).
  if (!canApprove(task.status) && task.status !== 'failed') {
    return NextResponse.json(
      { error: 'Bu görev onaylanamaz. Yalnızca öneri veya başarısız durumundaki görevler çalıştırılabilir.' },
      { status: 409 }
    )
  }

  // Shared daily budget across composer generations and task executions.
  const startOfDay = new Date()
  startOfDay.setHours(0, 0, 0, 0)
  const jobsToday = await countJobsSince(supabase, user.id, startOfDay.toISOString())
  const maxPerDay = Number(process.env.AI_MAX_JOBS_PER_DAY_PER_USER ?? '20') || 20
  if (jobsToday >= Math.min(Math.max(maxPerDay, 1), 500)) {
    return NextResponse.json(
      { error: `Günlük AI işlemleri limitinize ulaştınız (${Math.min(Math.max(maxPerDay, 1), 500)}). Yarın tekrar deneyin.` },
      { status: 429 }
    )
  }

  if (canApprove(task.status)) {
    // proposed → approved
    await updateTaskStatus(supabase, task.id, { status: 'approved' })
  }

  // approved → processing
  await updateTaskStatus(supabase, task.id, { status: 'processing' })

  try {
    // Capability routing: pick an enabled model with a real text adapter.
    const model = selectModel('text_generation')
    if (!model) {
      return NextResponse.json(
        { error: 'Metin üretimi için kullanılabilir bir model yok. Lütfen daha sonra tekrar deneyin.' },
        { status: 503 }
      )
    }
    const textConfig = buildTextConfigForModel(model)

    const context = await buildBusinessContext(supabase, user.id, task.workspace_id)
    const metadata = taskPromptMetadata(task, context)
    const execution = await executeTaskContent(context, metadata, textConfig)

    // Execution record: generation job + asset linked to the task.
    const job = await insertGenerationJobForTask(supabase, {
      user_id: user.id,
      workspace_id: task.workspace_id,
      marketing_task_id: task.id,
      params: {
        prompt: task.objective,
        task_title: task.title,
        content_type: task.content_type,
        target_audience: metadata.target_audience,
        catalog_item_name: metadata.catalog_item_name,
      },
      provider: model.provider,
      model: model.modelId,
    })
    const asset = await insertGeneratedAssetForTask(supabase, {
      job_id: job.id,
      user_id: user.id,
      workspace_id: task.workspace_id,
      content: execution.content,
      meta: { task_title: task.title, modelKey: model.key },
    })

    await updateTaskStatus(supabase, task.id, { status: 'completed' })

    const executions = await findTaskExecutions(supabase, task.id)
    return NextResponse.json({ task: { ...task, status: 'completed' }, executions })
  } catch (error) {
    console.error('[ai] task execution failed:', error)
    const sanitized = sanitizeTaskError(error)
    await updateTaskStatus(supabase, task.id, {
      status: 'failed',
      error_code: sanitized.code,
      error_message: sanitized.message,
    })
    return NextResponse.json({ job: null, error: sanitized }, { status: 200 })
  }
}
