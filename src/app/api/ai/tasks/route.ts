import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { listTasks } from '@/lib/ai/task-service'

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

// GET /api/ai/tasks?limit=30&status=proposed — the user's marketing tasks.
export async function GET(request: Request) {
  const supabase = createSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Bu işlem için giriş yapmalısınız.' }, { status: 401 })
  }

  const params = new URL(request.url).searchParams
  const limitRaw = Number(params.get('limit') ?? '30')
  const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(Math.trunc(limitRaw), 1), 50) : 30
  const status = params.get('status') ?? undefined

  const tasks = await listTasks(supabase, user.id, { limit, status: status ?? undefined })
  return NextResponse.json({ tasks })
}
