-- Phase 2.7.1 — Persistent conversation architecture
-- Additive + idempotent. No existing table, column or policy is modified.
--
-- NOT APPLIED TO PRODUCTION YET — requires separate owner approval.

-- ---------------------------------------------------------------------------
-- 1) conversations — one workspace conversation thread
-- ---------------------------------------------------------------------------
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  workspace_id uuid not null references public.business_workspaces (id) on delete cascade,
  title text not null default 'Yeni görüşme',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists conversations_user_updated_idx
  on public.conversations (user_id, updated_at desc);

alter table public.conversations enable row level security;

drop policy if exists "Users can view their own conversations" on public.conversations;
create policy "Users can view their own conversations"
  on public.conversations for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own conversations" on public.conversations;
create policy "Users can insert their own conversations"
  on public.conversations for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own conversations" on public.conversations;
create policy "Users can update their own conversations"
  on public.conversations for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own conversations" on public.conversations;
create policy "Users can delete their own conversations"
  on public.conversations for delete
  to authenticated
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 2) conversation_messages — user + assistant messages with references
-- ---------------------------------------------------------------------------
create table if not exists public.conversation_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  text text not null,
  media_ids jsonb not null default '[]'::jsonb,
  catalog_item_id uuid references public.catalog_items (id) on delete set null,
  generation_job_id uuid references public.generation_jobs (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists conversation_messages_conversation_idx
  on public.conversation_messages (conversation_id, created_at);

alter table public.conversation_messages enable row level security;

drop policy if exists "Users can view their own conversation messages" on public.conversation_messages;
create policy "Users can view their own conversation messages"
  on public.conversation_messages for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own conversation messages" on public.conversation_messages;
create policy "Users can insert their own conversation messages"
  on public.conversation_messages for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own conversation messages" on public.conversation_messages;
create policy "Users can delete their own conversation messages"
  on public.conversation_messages for delete
  to authenticated
  using (auth.uid() = user_id);
