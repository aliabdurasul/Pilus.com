-- Catalog items (products & services) owned by a business workspace.
-- Core data source for the future AI content pipeline; scope here is plain CRUD.

create table catalog_items (
  id uuid default gen_random_uuid() primary key,
  workspace_id uuid references business_workspaces on delete cascade not null,
  type text not null check (type in ('product', 'service')),
  name text not null,
  description text,
  price numeric(12, 2) check (price is null or price >= 0),
  currency text not null default 'TRY' check (char_length(currency) = 3),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Workspace-scoped listing is the only access pattern; covers FK lookups too.
create index catalog_items_workspace_sort_idx
  on catalog_items (workspace_id, sort_order);

-- Enable RLS
alter table catalog_items enable row level security;

-- Ownership is resolved through the parent workspace:
-- a row is visible/editable only when its workspace belongs to auth.uid().
create policy "Users can view their workspace catalog items"
  on catalog_items for select
  to authenticated
  using (
    exists (
      select 1 from business_workspaces w
      where w.id = workspace_id and w.user_id = auth.uid()
    )
  );

create policy "Users can insert items into their own workspace"
  on catalog_items for insert
  to authenticated
  with check (
    exists (
      select 1 from business_workspaces w
      where w.id = workspace_id and w.user_id = auth.uid()
    )
  );

create policy "Users can update items in their own workspace"
  on catalog_items for update
  to authenticated
  using (
    exists (
      select 1 from business_workspaces w
      where w.id = workspace_id and w.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from business_workspaces w
      where w.id = workspace_id and w.user_id = auth.uid()
    )
  );

create policy "Users can delete items in their own workspace"
  on catalog_items for delete
  to authenticated
  using (
    exists (
      select 1 from business_workspaces w
      where w.id = workspace_id and w.user_id = auth.uid()
    )
  );

-- Reuse the updated_at trigger function created with business_workspaces.
create trigger update_catalog_items_updated_at
  before update on catalog_items
  for each row
  execute function public.update_updated_at_column();
