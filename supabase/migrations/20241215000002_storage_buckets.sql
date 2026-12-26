-- Create storage bucket for business logos (idempotent)
-- 5 MB limit; MIME allowlist covers formats browsers actually send for logo uploads.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'business-logos',
  'business-logos',
  true,
  5242880, -- 5 MB
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif']
)
on conflict (id) do nothing;

-- Ensure limits are also applied if the bucket already existed (e.g. created via dashboard)
update storage.buckets
set file_size_limit = 5242880, -- 5 MB
    allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp', 'image/gif']
where id = 'business-logos';

-- NOTE: no "alter table storage.objects enable row level security" here —
-- Supabase enables RLS on storage.objects by default and the postgres role
-- cannot alter storage schema objects (42501 must be owner of table objects).

-- Allow public read access to logos (public bucket decision preserved)
create policy "Public can view logos"
  on storage.objects for select
  using (bucket_id = 'business-logos');

-- Allow authenticated users to upload their own logos
-- Path convention: <auth.uid()>/<filename> — matches the upload route (${user.id}/${Date.now()}.${ext})
create policy "Users can upload their own logos"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'business-logos'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

-- Allow users to update their own logos (explicit WITH CHECK)
create policy "Users can update their own logos"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'business-logos'
    and auth.uid()::text = (storage.foldername(name))[1]
  )
  with check (
    bucket_id = 'business-logos'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

-- Allow users to delete their own logos
create policy "Users can delete their own logos"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'business-logos'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
