import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { findTask, findTaskExecutions } from '@/lib/ai/task-service'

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

// GET /api/ai/tasks/[id] — task detail with execution history.
export async function GET(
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

  const executions = await findTaskExecutions(supabase, task.id)
  return NextResponse.json({ task, executions })
}
