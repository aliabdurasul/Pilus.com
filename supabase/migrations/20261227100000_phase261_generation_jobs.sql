-- Phase 2.6.1 — AI generation infrastructure
-- Adds generation job tracking, generated asset persistence and the private
-- output bucket. Fully additive + idempotent: existing tables, buckets and
-- policies are untouched.
--
-- NOT APPLIED TO PRODUCTION YET — requires separate owner approval.

-- ---------------------------------------------------------------------------
-- 1) Private storage bucket for AI-generated assets
--    Path convention: <auth.uid()>/<workspace_id>/<uuid>.<ext>
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media-generated',
  'media-generated',
  false,
  52428800, -- 50 MB
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update
set public = false,
    file_size_limit = 52428800,
    allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp'];

-- ---------------------------------------------------------------------------
-- 2) generation_jobs — one row per AI generation request
-- ---------------------------------------------------------------------------
create table if not exists public.generation_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  workspace_id uuid not null references public.business_workspaces (id) on delete cascade,
  source_media_id uuid references public.media_files (id) on delete set null,
  job_type text not null check (job_type in ('text_generation')),
  status text not null default 'pending'
    check (status in ('pending', 'processing', 'completed', 'failed', 'canceled')),
  params jsonb not null default '{}'::jsonb,
  provider text not null,
  model text not null,
  attempt integer not null default 1 check (attempt >= 1),
  client_request_id uuid unique,
  error_code text,
  error_message text,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  completed_at timestamptz
);

create index if not exists generation_jobs_user_created_idx
  on public.generation_jobs (user_id, created_at desc);
create index if not exists generation_jobs_workspace_created_idx
  on public.generation_jobs (workspace_id, created_at desc);
create index if not exists generation_jobs_user_status_idx
  on public.generation_jobs (user_id, status);

alter table public.generation_jobs enable row level security;

drop policy if exists "Users can view their own generation jobs" on public.generation_jobs;
create policy "Users can view their own generation jobs"
  on public.generation_jobs for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own generation jobs" on public.generation_jobs;
create policy "Users can insert their own generation jobs"
  on public.generation_jobs for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own generation jobs" on public.generation_jobs;
create policy "Users can update their own generation jobs"
  on public.generation_jobs for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own generation jobs" on public.generation_jobs;
create policy "Users can delete their own generation jobs"
  on public.generation_jobs for delete
  to authenticated
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 3) generated_assets — outputs (text now, images in later phases)
-- ---------------------------------------------------------------------------
create table if not exists public.generated_assets (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.generation_jobs (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  workspace_id uuid not null references public.business_workspaces (id) on delete cascade,
  asset_type text not null check (asset_type in ('text', 'image')),
  content text,
  storage_path text,
  mime_type text,
  meta jsonb not null default '{}'::jsonb,
  is_approved boolean not null default false,
  created_at timestamptz not null default now(),
  constraint generated_assets_payload_check check (
    (asset_type = 'text' and content is not null)
    or (asset_type = 'image' and storage_path is not null)
  )
);

create index if not exists generated_assets_job_idx
  on public.generated_assets (job_id);
create index if not exists generated_assets_user_created_idx
  on public.generated_assets (user_id, created_at desc);

alter table public.generated_assets enable row level security;

drop policy if exists "Users can view their own generated assets" on public.generated_assets;
create policy "Users can view their own generated assets"
  on public.generated_assets for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own generated assets" on public.generated_assets;
create policy "Users can insert their own generated assets"
  on public.generated_assets for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own generated assets" on public.generated_assets;
create policy "Users can update their own generated assets"
  on public.generated_assets for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own generated assets" on public.generated_assets;
create policy "Users can delete their own generated assets"
  on public.generated_assets for delete
  to authenticated
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 4) storage.objects policies for the media-generated bucket
--    Ownership = first path folder must equal the user's id.
-- ---------------------------------------------------------------------------
drop policy if exists "Generated: users can view own files" on storage.objects;
create policy "Generated: users can view own files"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'media-generated'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "Generated: users can upload own files" on storage.objects;
create policy "Generated: users can upload own files"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'media-generated'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "Generated: users can update own files" on storage.objects;
create policy "Generated: users can update own files"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'media-generated'
    and auth.uid()::text = (storage.foldername(name))[1]
  )
  with check (
    bucket_id = 'media-generated'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "Generated: users can delete own files" on storage.objects;
create policy "Generated: users can delete own files"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'media-generated'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
