import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { canReject, findTask, updateTaskStatus } from '@/lib/ai/task-service'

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

// POST /api/ai/tasks/[id]/reject — user declines the proposed task.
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
  if (!canReject(task.status)) {
    return NextResponse.json(
      { error: 'Yalnızca öneri (proposed) durumundaki görevler reddedilebilir.' },
      { status: 409 }
    )
  }

  await updateTaskStatus(supabase, task.id, { status: 'rejected' })
  return NextResponse.json({ task: { ...task, status: 'rejected' } })
}
