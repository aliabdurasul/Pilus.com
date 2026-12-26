-- Phase 2.5 — Media intake
-- Adds the private "media" storage bucket and the media_files metadata table.
-- Fully additive + idempotent: existing tables, buckets and policies untouched.

-- ---------------------------------------------------------------------------
-- 1) Private storage bucket for Agent media uploads
--    Path convention: <auth.uid()>/<workspace_id>/<uuid>.<ext>
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media',
  'media',
  false, -- private: access only through RLS-authorized signed URLs
  52428800, -- 50 MB
  array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime']
)
on conflict (id) do update
set public = false,
    file_size_limit = 52428800,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime'];

-- ---------------------------------------------------------------------------
-- 2) Media metadata table
-- ---------------------------------------------------------------------------
create table if not exists public.media_files (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  workspace_id uuid not null references public.business_workspaces (id) on delete cascade,
  storage_path text not null unique,
  original_filename text not null,
  mime_type text not null,
  file_size bigint not null,
  media_type text not null check (media_type in ('image', 'video')),
  upload_status text not null default 'uploaded'
    check (upload_status in ('uploaded', 'processing', 'failed')),
  created_at timestamptz not null default now()
);

create index if not exists media_files_user_created_idx
  on public.media_files (user_id, created_at desc);

alter table public.media_files enable row level security;

drop policy if exists "Users can view their own media files" on public.media_files;
create policy "Users can view their own media files"
  on public.media_files for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own media files" on public.media_files;
create policy "Users can insert their own media files"
  on public.media_files for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own media files" on public.media_files;
create policy "Users can update their own media files"
  on public.media_files for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own media files" on public.media_files;
create policy "Users can delete their own media files"
  on public.media_files for delete
  to authenticated
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 3) storage.objects policies for the media bucket
--    Ownership = first path folder must equal the user's id.
--    NOTE: RLS on storage.objects is enabled by Supabase by default and the
--    postgres role cannot alter storage schema objects (see 20241215000002).
-- ---------------------------------------------------------------------------
drop policy if exists "Media: users can view own files" on storage.objects;
create policy "Media: users can view own files"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'media'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "Media: users can upload own files" on storage.objects;
create policy "Media: users can upload own files"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'media'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "Media: users can update own files" on storage.objects;
create policy "Media: users can update own files"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'media'
    and auth.uid()::text = (storage.foldername(name))[1]
  )
  with check (
    bucket_id = 'media'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "Media: users can delete own files" on storage.objects;
create policy "Media: users can delete own files"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'media'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
