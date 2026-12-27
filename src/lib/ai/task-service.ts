// SERVER-ONLY: marketing task lifecycle service.
// proposed → approved → processing → completed | failed
// proposed → rejected; proposed | approved → canceled
// Only explicit user decisions move a task forward — nothing auto-approves,
// and nothing is published (publishing does not exist yet).

import type { SupabaseClient } from '@supabase/supabase-js'
import type { BusinessContext } from './business-context'

export const TASK_STATUSES = [
  'proposed',
  'approved',
  'rejected',
  'canceled',
  'processing',
  'completed',
  'failed',
] as const

export type TaskStatus = (typeof TASK_STATUSES)[number]

export interface MarketingTaskRow {
  id: string
  user_id: string
  workspace_id: string
  recommendation_id: string | null
  catalog_item_id: string | null
  title: string
  objective: string
  content_type: string
  target_audience: string | null
  required_media: string | null
  expected_output: string | null
  missing_info: string[]
  status: TaskStatus
  provider: string | null
  model: string | null
  error_code: string | null
  error_message: string | null
  created_at: string
  updated_at: string
}

export interface TaskExecutionRecord {
  id: string
  job_id: string
  status: string
  provider: string | null
  model: string | null
  content: string | null
  created_at: string
}

// ---------------------------------------------------------------------------
// Pure transition rules (unit-testable)
// ---------------------------------------------------------------------------

const ALLOWED_TRANSITIONS: Record<TaskStatus, TaskStatus[]> = {
  proposed: ['approved', 'rejected', 'canceled'],
  approved: ['processing', 'canceled'],
  processing: ['completed', 'failed'],
  completed: [],
  failed: ['processing'], // task-level retry re-runs the execution
  rejected: [],
  canceled: [],
}

export function canTransition(from: TaskStatus, to: TaskStatus): boolean {
  return (ALLOWED_TRANSITIONS[from] ?? []).includes(to)
}

export function canApprove(status: TaskStatus): boolean {
  return status === 'proposed'
}

export function canReject(status: TaskStatus): boolean {
  return status === 'proposed'
}

export function canCancel(status: TaskStatus): boolean {
  return status === 'proposed' || status === 'approved'
}

export function canExecute(status: TaskStatus): boolean {
  return status === 'approved' || status === 'failed'
}

// ---------------------------------------------------------------------------
// Database operations (RLS-scoped)
// ---------------------------------------------------------------------------

export async function findTask(
  supabase: SupabaseClient,
  userId: string,
  taskId: string
): Promise<MarketingTaskRow | null> {
  const { data } = await supabase
    .from('marketing_tasks')
    .select('*')
    .eq('id', taskId)
    .eq('user_id', userId)
    .maybeSingle()
  return (data as MarketingTaskRow | null) ?? null
}

export async function listTasks(
  supabase: SupabaseClient,
  userId: string,
  options: { limit: number; status?: string }
): Promise<MarketingTaskRow[]> {
  let query = supabase
    .from('marketing_tasks')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(options.limit)
  if (options.status) query = query.eq('status', options.status)
  const { data } = await query
  return (data ?? []) as MarketingTaskRow[]
}

export async function insertTask(
  supabase: SupabaseClient,
  values: {
    user_id: string
    workspace_id: string
    recommendation_id: string | null
    catalog_item_id: string | null
    title: string
    objective: string
    content_type: string
    target_audience: string | null
    required_media: string | null
    expected_output: string | null
    missing_info: string[]
  }
): Promise<MarketingTaskRow> {
  const { data, error } = await supabase
    .from('marketing_tasks')
    .insert({ ...values, status: 'proposed' })
    .select()
    .single()
  if (error || !data) {
    throw new Error('Görev kaydı oluşturulamadı.')
  }
  return data as MarketingTaskRow
}

export async function updateTaskStatus(
  supabase: SupabaseClient,
  taskId: string,
  patch: Partial<
    Pick<MarketingTaskRow, 'status' | 'provider' | 'model' | 'error_code' | 'error_message' | 'updated_at'>
  >
): Promise<void> {
  const { error } = await supabase
    .from('marketing_tasks')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('id', taskId)
  if (error) {
    throw new Error('Görev durumu güncellenemedi.')
  }
}

export interface TaskExecutionView {
  job_id: string
  status: string
  provider: string | null
  model: string | null
  content: string | null
  created_at: string
}

/** Task executions = generation jobs linked to the task, newest first. */
export async function findTaskExecutions(
  supabase: SupabaseClient,
  taskId: string
): Promise<TaskExecutionView[]> {
  const { data } = await supabase
    .from('generation_jobs')
    .select('id, status, provider, model, created_at, generated_assets(content)')
    .eq('marketing_task_id', taskId)
    .order('created_at', { ascending: false })
    .limit(10)

  return ((data ?? []) as Array<{
    id: string
    status: string
    provider: string | null
    model: string | null
    created_at: string
    generated_assets: Array<{ content: string | null }> | null
  }>).map((row) => ({
    job_id: row.id,
    status: row.status,
    provider: row.provider,
    model: row.model,
    content: row.generated_assets?.[0]?.content ?? null,
    created_at: row.created_at,
  }))
}

/** Builds the prompt-ready task metadata from the row + business context. */
export function taskPromptMetadata(
  task: MarketingTaskRow,
  context: BusinessContext
): { title: string; objective: string; content_type: string; target_audience: string | null; catalog_item_name: string | null } {
  const catalogItem = task.catalog_item_id
    ? context.catalog.find((c) => c.id === task.catalog_item_id)
    : undefined
  return {
    title: task.title,
    objective: task.objective,
    content_type: task.content_type,
    target_audience: task.target_audience ?? context.profile.targetAudience,
    catalog_item_name: catalogItem?.name ?? null,
  }
}

/** Maps any thrown error to a client-safe { code, message } pair. */
export function sanitizeTaskError(error: unknown): { code: string; message: string } {
  if (error instanceof Error && error.name === 'NoModelAvailableError') {
    return { code: 'no_model', message: error.message }
  }
  if (error instanceof Error && error.name === 'AiTextError') {
    const aiError = error as Error & { code?: string }
    return { code: aiError.code ?? 'provider_error', message: error.message }
  }
  if (error instanceof Error && error.message.includes('kimlik bilgisi bulunamadı')) {
    return { code: 'not_configured', message: 'AI servisi şu anda kullanılamıyor. Lütfen daha sonra tekrar deneyin.' }
  }
  // Unknown errors: never surface raw messages (may contain infrastructure
  // details). The original error is logged server-side by the caller.
  return { code: 'provider_error', message: 'Görev gerçekleştirilemedi. Lütfen tekrar deneyin.' }
}

/** Creates the execution record (generation job) linked to a marketing task. */
export async function insertGenerationJobForTask(
  supabase: SupabaseClient,
  values: {
    user_id: string
    workspace_id: string
    marketing_task_id: string
    params: Record<string, unknown>
    provider: string
    model: string
  }
): Promise<{ id: string }> {
  const { data, error } = await supabase
    .from('generation_jobs')
    .insert({
      user_id: values.user_id,
      workspace_id: values.workspace_id,
      marketing_task_id: values.marketing_task_id,
      job_type: 'text_generation',
      status: 'completed',
      params: values.params,
      provider: values.provider,
      model: values.model,
      attempt: 1,
    })
    .select('id')
    .single()
  if (error || !data) {
    throw new Error('İşlem kaydı oluşturulamadı.')
  }
  return data as { id: string }
}

/** Stores the generated content asset for a task execution. */
export async function insertGeneratedAssetForTask(
  supabase: SupabaseClient,
  values: {
    job_id: string
    user_id: string
    workspace_id: string
    content: string
    meta: Record<string, unknown>
  }
): Promise<{ id: string }> {
  const { data, error } = await supabase
    .from('generated_assets')
    .insert({
      job_id: values.job_id,
      user_id: values.user_id,
      workspace_id: values.workspace_id,
      asset_type: 'text',
      content: values.content,
      meta: values.meta,
      is_approved: false,
    })
    .select('id')
    .single()
  if (error || !data) {
    throw new Error('Üretilen içerik kaydedilemedi.')
  }
  return data as { id: string }
}
