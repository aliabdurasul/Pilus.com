-- Phase 2.6.2 — Marketing Operator: business intelligence, recommendations,
-- marketing tasks and the generation link. Fully additive + idempotent:
-- no existing table, column, bucket or policy is modified or removed.

-- ---------------------------------------------------------------------------
-- 1) business_profiles — Business Intelligence extension (1:1 workspace)
-- ---------------------------------------------------------------------------
create table if not exists public.business_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  workspace_id uuid not null unique references public.business_workspaces (id) on delete cascade,
  target_audience text,
  location text,
  highlights text,
  active_campaigns text,
  updated_at timestamptz not null default now()
);

alter table public.business_profiles enable row level security;

drop policy if exists "Users can view their own business profile" on public.business_profiles;
create policy "Users can view their own business profile"
  on public.business_profiles for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own business profile" on public.business_profiles;
create policy "Users can insert their own business profile"
  on public.business_profiles for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own business profile" on public.business_profiles;
create policy "Users can update their own business profile"
  on public.business_profiles for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own business profile" on public.business_profiles;
create policy "Users can delete their own business profile"
  on public.business_profiles for delete
  to authenticated
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 2) marketing_recommendations — AI Marketing Brain suggestions
-- ---------------------------------------------------------------------------
create table if not exists public.marketing_recommendations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  workspace_id uuid not null references public.business_workspaces (id) on delete cascade,
  title text not null,
  objective text not null,
  content_type text not null check (content_type in (
    'product_promotion', 'weekly_campaign', 'discount_announcement',
    'seasonal_content', 'instagram_post', 'photo_to_ad', 'brand_content'
  )),
  related_catalog_item_id uuid references public.catalog_items (id) on delete set null,
  related_catalog_item_name text,
  target_audience text,
  required_media text,
  expected_output text,
  missing_info jsonb not null default '[]'::jsonb,
  requires_approval boolean not null default true,
  status text not null default 'new' check (status in ('new', 'accepted', 'dismissed')),
  provider text,
  model text,
  created_at timestamptz not null default now()
);

create index if not exists marketing_recommendations_user_created_idx
  on public.marketing_recommendations (user_id, created_at desc);

alter table public.marketing_recommendations enable row level security;

drop policy if exists "Users can view their own recommendations" on public.marketing_recommendations;
create policy "Users can view their own recommendations"
  on public.marketing_recommendations for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own recommendations" on public.marketing_recommendations;
create policy "Users can insert their own recommendations"
  on public.marketing_recommendations for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own recommendations" on public.marketing_recommendations;
create policy "Users can update their own recommendations"
  on public.marketing_recommendations for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own recommendations" on public.marketing_recommendations;
create policy "Users can delete their own recommendations"
  on public.marketing_recommendations for delete
  to authenticated
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 3) marketing_tasks — task-based AI operator lifecycle
--    proposed → approved → processing → completed | failed
--    proposed → rejected; proposed | approved → canceled
-- ---------------------------------------------------------------------------
create table if not exists public.marketing_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  workspace_id uuid not null references public.business_workspaces (id) on delete cascade,
  recommendation_id uuid references public.marketing_recommendations (id) on delete set null,
  catalog_item_id uuid references public.catalog_items (id) on delete set null,
  title text not null,
  objective text not null,
  content_type text not null check (content_type in (
    'product_promotion', 'weekly_campaign', 'discount_announcement',
    'seasonal_content', 'instagram_post', 'photo_to_ad', 'brand_content'
  )),
  target_audience text,
  required_media text,
  expected_output text,
  missing_info jsonb not null default '[]'::jsonb,
  status text not null default 'proposed' check (status in (
    'proposed', 'approved', 'rejected', 'canceled', 'processing', 'completed', 'failed'
  )),
  provider text,
  model text,
  error_code text,
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists marketing_tasks_user_created_idx
  on public.marketing_tasks (user_id, created_at desc);
create index if not exists marketing_tasks_user_status_idx
  on public.marketing_tasks (user_id, status);

alter table public.marketing_tasks enable row level security;

drop policy if exists "Users can view their own marketing tasks" on public.marketing_tasks;
create policy "Users can view their own marketing tasks"
  on public.marketing_tasks for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own marketing tasks" on public.marketing_tasks;
create policy "Users can insert their own marketing tasks"
  on public.marketing_tasks for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own marketing tasks" on public.marketing_tasks;
create policy "Users can update their own marketing tasks"
  on public.marketing_tasks for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own marketing tasks" on public.marketing_tasks;
create policy "Users can delete their own marketing tasks"
  on public.marketing_tasks for delete
  to authenticated
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 4) Link generation executions to marketing tasks + catalog items
-- ---------------------------------------------------------------------------
alter table public.generation_jobs
  add column if not exists marketing_task_id uuid references public.marketing_tasks (id) on delete set null;

alter table public.generation_jobs
  add column if not exists catalog_item_id uuid references public.catalog_items (id) on delete set null;

create index if not exists generation_jobs_marketing_task_idx
  on public.generation_jobs (marketing_task_id);
