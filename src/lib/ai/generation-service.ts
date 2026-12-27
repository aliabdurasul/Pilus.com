// SERVER-ONLY: AI generation job lifecycle.
//
// State machine:  pending → processing → completed | failed
// (canceled reserved for future use).
//
// Processing is inline (await) inside the requesting function — the simplest
// reliable architecture on Vercel Hobby (Fluid compute, 300 s max). A lazy
// reaper marks jobs stuck in 'processing' as failed when read, covering
// client disconnects without cron infrastructure.

import type { SupabaseClient } from '@supabase/supabase-js'
import { AiConfigError, type AiTextConfig } from './config'
import { AiTextError, generateText } from './text-client'

export const GENERATION_JOB_TYPE = 'text_generation' as const

export const GENERATION_STATUSES = [
  'pending',
  'processing',
  'completed',
  'failed',
  'canceled',
] as const

export type GenerationStatus = (typeof GENERATION_STATUSES)[number]

/** Jobs stuck in 'processing' longer than this are lazily marked failed. */
export const STALE_PROCESSING_MS = 10 * 60 * 1000

export interface GenerationPayload {
  prompt: string
  maxTokens?: number
  temperature?: number
}

export interface GenerationJobRow {
  id: string
  user_id: string
  workspace_id: string
  source_media_id: string | null
  job_type: string
  status: GenerationStatus
  params: GenerationPayload & Record<string, unknown>
  provider: string
  model: string
  attempt: number
  client_request_id: string | null
  error_code: string | null
  error_message: string | null
  created_at: string
  started_at: string | null
  completed_at: string | null
}

export interface GeneratedAssetRow {
  id: string
  job_id: string
  user_id: string
  workspace_id: string
  asset_type: 'text' | 'image'
  content: string | null
  storage_path: string | null
  mime_type: string | null
  meta: Record<string, unknown>
  is_approved: boolean
  created_at: string
}

// ---------------------------------------------------------------------------
// Pure validation / rules (unit-testable without a database)
// ---------------------------------------------------------------------------

export type Validated<T> = { ok: true; value: T } | { ok: false; error: string }

export function validateGenerationPayload(
  input: unknown,
  maxPromptChars: number,
  maxOutputTokens: number
): Validated<GenerationPayload> {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    return { ok: false, error: 'Geçersiz istek gövdesi.' }
  }

  const raw = input as Record<string, unknown>

  const prompt = typeof raw.prompt === 'string' ? raw.prompt.trim() : ''
  if (prompt.length === 0) {
    return { ok: false, error: 'Ne hazırlamamı istediğinizi anlatın (prompt zorunlu).' }
  }
  if (prompt.length > maxPromptChars) {
    return {
      ok: false,
      error: `İstek metni çok uzun. En fazla ${maxPromptChars} karakter kullanabilirsiniz.`,
    }
  }

  const payload: GenerationPayload = { prompt }

  if (raw.maxTokens !== undefined) {
    if (typeof raw.maxTokens !== 'number' || !Number.isInteger(raw.maxTokens) || raw.maxTokens <= 0) {
      return { ok: false, error: 'maxTokens pozitif bir tam sayı olmalı.' }
    }
    if (raw.maxTokens > maxOutputTokens) {
      return { ok: false, error: `maxTokens en fazla ${maxOutputTokens} olabilir.` }
    }
    payload.maxTokens = raw.maxTokens
  }

  if (raw.temperature !== undefined) {
    if (typeof raw.temperature !== 'number' || !Number.isFinite(raw.temperature) || raw.temperature < 0 || raw.temperature > 2) {
      return { ok: false, error: 'temperature 0 ile 2 arasında bir sayı olmalı.' }
    }
    payload.temperature = raw.temperature
  }

  return { ok: true, value: payload }
}

/** Retries are only allowed for failed jobs that have attempts left. */
export function canRetryJob(
  job: { status: string; attempt: number },
  maxAttempts: number
): boolean {
  return job.status === 'failed' && job.attempt < maxAttempts
}

/** True when a 'processing' job has exceeded its time budget (lazy reaper). */
export function isProcessingStale(
  job: { status: string; started_at: string | null },
  now: number,
  thresholdMs: number = STALE_PROCESSING_MS
): boolean {
  if (job.status !== 'processing' || !job.started_at) return false
  const started = Date.parse(job.started_at)
  if (!Number.isFinite(started)) return false
  return now - started > thresholdMs
}

export interface SanitizedError {
  code: string
  message: string
}

/** Maps any thrown error to a client-safe { code, message } pair. */
export function sanitizeGenerationError(error: unknown): SanitizedError {
  if (error instanceof AiTextError) {
    return { code: error.code, message: error.message }
  }
  if (error instanceof AiConfigError) {
    return { code: 'not_configured', message: 'AI servisi şu anda kullanılamıyor. Lütfen daha sonra tekrar deneyin.' }
  }
  // Unknown errors: never surface raw messages (may contain infrastructure
  // details). The original error is logged server-side by the caller.
  return { code: 'provider_error', message: 'İçerik üretilemedi. Lütfen tekrar deneyin.' }
}

// ---------------------------------------------------------------------------
// Database operations (thin wrappers over RLS-scoped queries)
// ---------------------------------------------------------------------------

export async function countJobsSince(
  supabase: SupabaseClient,
  userId: string,
  sinceIso: string
): Promise<number> {
  const { count } = await supabase
    .from('generation_jobs')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .gte('created_at', sinceIso)
  return count ?? 0
}

export async function countActiveJobs(supabase: SupabaseClient, userId: string): Promise<number> {
  const { count } = await supabase
    .from('generation_jobs')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .in('status', ['pending', 'processing'])
  return count ?? 0
}

export async function findClientRequestJob(
  supabase: SupabaseClient,
  userId: string,
  clientRequestId: string
): Promise<GenerationJobRow | null> {
  const { data } = await supabase
    .from('generation_jobs')
    .select('*')
    .eq('user_id', userId)
    .eq('client_request_id', clientRequestId)
    .maybeSingle()
  return (data as GenerationJobRow | null) ?? null
}

export async function insertGenerationJob(
  supabase: SupabaseClient,
  values: {
    user_id: string
    workspace_id: string
    source_media_id: string | null
    catalog_item_id?: string | null
    params: GenerationPayload
    promptContext?: string | null
    provider: string
    model: string
    client_request_id: string | null
  }
): Promise<GenerationJobRow> {
  const { promptContext, ...rest } = values
  const { data, error } = await supabase
    .from('generation_jobs')
    .insert({
      ...rest,
      catalog_item_id: rest.catalog_item_id ?? null,
      job_type: GENERATION_JOB_TYPE,
      status: 'pending',
      attempt: 1,
    })
    .select()
    .single()
  if (error || !data) {
    throw new AiTextError('İşlem kaydı oluşturulamadı. Lütfen tekrar deneyin.', {
      code: 'provider_error',
    })
  }
  const job = data as GenerationJobRow
  if (promptContext) {
    // Keep the product context with the job so the prompt is reproducible.
    job.params = { ...job.params, product_context: promptContext }
  }
  return job
}

export async function updateJobStatus(
  supabase: SupabaseClient,
  jobId: string,
  patch: Partial<Pick<GenerationJobRow, 'status' | 'attempt' | 'error_code' | 'error_message' | 'started_at' | 'completed_at'>>
): Promise<void> {
  const { error } = await supabase.from('generation_jobs').update(patch).eq('id', jobId)
  if (error) {
    throw new AiTextError('İşlem durumu güncellenemedi.', { code: 'provider_error' })
  }
}

export async function insertTextAsset(
  supabase: SupabaseClient,
  values: {
    job_id: string
    user_id: string
    workspace_id: string
    content: string
    meta: Record<string, unknown>
  }
): Promise<GeneratedAssetRow> {
  const { data, error } = await supabase
    .from('generated_assets')
    .insert({ ...values, asset_type: 'text' })
    .select()
    .single()
  if (error || !data) {
    throw new AiTextError('Üretilen içerik kaydedilemedi.', { code: 'provider_error' })
  }
  return data as GeneratedAssetRow
}

export async function findJobWithAssets(
  supabase: SupabaseClient,
  userId: string,
  jobId: string
): Promise<{ job: GenerationJobRow; assets: GeneratedAssetRow[] } | null> {
  const { data: job } = await supabase
    .from('generation_jobs')
    .select('*')
    .eq('id', jobId)
    .eq('user_id', userId)
    .maybeSingle()
  if (!job) return null

  const { data: assets } = await supabase
    .from('generated_assets')
    .select('*')
    .eq('job_id', jobId)
    .order('created_at', { ascending: true })

  return {
    job: job as GenerationJobRow,
    assets: (assets ?? []) as GeneratedAssetRow[],
  }
}

export async function listGenerationJobs(
  supabase: SupabaseClient,
  userId: string,
  options: { limit: number; status?: string }
): Promise<GenerationJobRow[]> {
  let query = supabase
    .from('generation_jobs')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(options.limit)
  if (options.status) {
    query = query.eq('status', options.status)
  }
  const { data } = await query
  return (data ?? []) as GenerationJobRow[]
}

// ---------------------------------------------------------------------------
// Execution
// ---------------------------------------------------------------------------

const SYSTEM_PROMPT =
  'Sen PILUS adlı yapay zeka pazarlama asistanısın. Küçük işletme sahiplerine Türkçe, ' +
  'net ve uygulanabilir pazarlama içeriği üretirsin. Yanıtlarında işletmenin tonuna ' +
  've isteğine uyarsın; gereksiz teknik detay vermezsin.'

/**
 * Runs a pending job: pending → processing → completed | failed.
 * The provider call inherits the text client's timeout/retry behavior.
 */
export async function runGenerationJob(
  supabase: SupabaseClient,
  job: GenerationJobRow,
  textConfig: AiTextConfig
): Promise<{ job: GenerationJobRow; asset: GeneratedAssetRow | null; error?: SanitizedError }> {
  await updateJobStatus(supabase, job.id, {
    status: 'processing',
    started_at: new Date().toISOString(),
  })

  const params = job.params ?? ({} as GenerationPayload)
  const productContext = typeof job.params.product_context === 'string' ? job.params.product_context : null

  try {
    const result = await generateText(
      {
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: productContext ? `${params.prompt}\n\n${productContext}` : params.prompt },
        ],
        temperature: params.temperature,
        maxTokens: params.maxTokens,
        extra: textConfig.extraBody,
      },
      textConfig
    )

    const asset = await insertTextAsset(supabase, {
      job_id: job.id,
      user_id: job.user_id,
      workspace_id: job.workspace_id,
      content: result.content,
      meta: { model: result.model, finishReason: result.finishReason ?? null, usage: result.usage ?? null },
    })

    const completedAt = new Date().toISOString()
    await updateJobStatus(supabase, job.id, { status: 'completed', completed_at: completedAt })

    return {
      job: { ...job, status: 'completed', completed_at: completedAt },
      asset,
    }
  } catch (error) {
    console.error('[ai] generation job failed:', error)
    const sanitized = sanitizeGenerationError(error)
    const completedAt = new Date().toISOString()
    await updateJobStatus(supabase, job.id, {
      status: 'failed',
      completed_at: completedAt,
      error_code: sanitized.code,
      error_message: sanitized.message,
    })
    return {
      job: {
        ...job,
        status: 'failed',
        error_code: sanitized.code,
        error_message: sanitized.message,
        completed_at: completedAt,
      },
      asset: null,
      error: sanitized,
    }
  }
}
