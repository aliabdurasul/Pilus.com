-- Trigger function for keeping updated_at current.
-- Defined before the trigger that references it (was missing in original migration).
create or replace function public.update_updated_at_column()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = pg_catalog.now();
  return new;
end;
$$;

-- Create business_workspaces table
-- Architecture: one user = one workspace (UNIQUE(user_id) preserved).
create table business_workspaces (
  id uuid default gen_random_uuid() primary key,
  user_id uuid default auth.uid() references auth.users on delete cascade not null unique,
  name text not null,
  sector text not null,
  description text,
  brand_name text,
  brand_color text,
  brand_voice text,
  logo_url text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS
alter table business_workspaces enable row level security;

-- Create policies (authenticated users only, restricted to the owning user)
create policy "Users can view their own workspaces"
  on business_workspaces for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Users can insert their own workspaces"
  on business_workspaces for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users can update their own workspaces"
  on business_workspaces for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their own workspaces"
  on business_workspaces for delete
  to authenticated
  using (auth.uid() = user_id);

-- Create updated_at trigger
create trigger update_business_workspaces_updated_at
  before update on business_workspaces
  for each row
  execute function public.update_updated_at_column();
