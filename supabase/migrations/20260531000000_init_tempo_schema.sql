create extension if not exists pgcrypto;

create type public.rounding_mode as enum ('nearest', 'up', 'down');
create type public.billing_type as enum ('hourly', 'fixed_fee', 'non_billable');
create type public.budget_type as enum ('hours', 'fees', 'none');
create type public.activity_action as enum ('created', 'updated', 'deleted');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  default_hourly_rate numeric(12, 2) not null default 0,
  rounding_increment_minutes integer not null default 0 check (rounding_increment_minutes >= 0),
  rounding_mode public.rounding_mode not null default 'nearest',
  currency text not null default 'AUD',
  week_start_day smallint not null default 1 check (week_start_day between 0 and 6),
  created_at timestamptz not null default now()
);

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  contact_name text,
  email text,
  currency text not null default 'AUD',
  archived boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_id uuid references public.clients(id) on delete set null,
  name text not null,
  code text,
  billing_type public.billing_type not null default 'hourly',
  default_hourly_rate numeric(12, 2),
  fixed_fee_amount numeric(12, 2),
  budget_type public.budget_type not null default 'none',
  budget_amount numeric(12, 2),
  budget_resets_monthly boolean not null default false,
  budget_alert_pct integer not null default 80 check (budget_alert_pct between 1 and 100),
  is_billable_default boolean not null default true,
  color text not null default '#0ea5e9',
  notes text,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  constraint projects_non_billable_rates check (
    billing_type <> 'non_billable' or (default_hourly_rate is null and fixed_fee_amount is null)
  ),
  constraint projects_fixed_fee_rates check (
    billing_type <> 'fixed_fee' or default_hourly_rate is null
  )
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  is_billable_default boolean not null default true,
  default_hourly_rate numeric(12, 2),
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

create table public.project_tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  task_id uuid not null references public.tasks(id) on delete cascade,
  hourly_rate numeric(12, 2),
  is_billable boolean,
  created_at timestamptz not null default now(),
  unique (project_id, task_id)
);

create table public.time_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete restrict,
  task_id uuid not null references public.tasks(id) on delete restrict,
  spent_date date not null default current_date,
  notes text,
  started_at timestamptz,
  ended_at timestamptz,
  is_running boolean not null default false,
  seconds integer not null default 0 check (seconds >= 0),
  is_billable boolean not null default true,
  hourly_rate_snapshot numeric(12, 2) not null default 0,
  locked boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint time_entries_running_shape check (
    (is_running = false) or (started_at is not null and ended_at is null)
  )
);

create unique index time_entries_one_running_per_user
  on public.time_entries (user_id)
  where is_running;

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete restrict,
  category text not null,
  amount numeric(12, 2) not null check (amount >= 0),
  notes text,
  receipt_path text,
  spent_date date not null default current_date,
  is_billable boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.activity_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entity_type text not null,
  entity_id uuid not null,
  action public.activity_action not null,
  summary text not null,
  created_at timestamptz not null default now()
);

create index clients_user_id_idx on public.clients(user_id);
create index projects_user_id_idx on public.projects(user_id);
create index projects_client_id_idx on public.projects(client_id);
create index tasks_user_id_idx on public.tasks(user_id);
create index project_tasks_project_id_idx on public.project_tasks(project_id);
create index project_tasks_task_id_idx on public.project_tasks(task_id);
create index time_entries_user_date_idx on public.time_entries(user_id, spent_date);
create index time_entries_project_task_idx on public.time_entries(project_id, task_id);
create index expenses_user_date_idx on public.expenses(user_id, spent_date);
create index activity_log_user_created_idx on public.activity_log(user_id, created_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_time_entries_updated_at
before update on public.time_entries
for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;

  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.clients enable row level security;
alter table public.projects enable row level security;
alter table public.tasks enable row level security;
alter table public.project_tasks enable row level security;
alter table public.time_entries enable row level security;
alter table public.expenses enable row level security;
alter table public.activity_log enable row level security;

create policy "profiles are owned by auth user"
on public.profiles for all
using (id = auth.uid())
with check (id = auth.uid());

create policy "clients are owned by auth user"
on public.clients for all
using (user_id = auth.uid())
with check (user_id = auth.uid());

create policy "projects are owned by auth user"
on public.projects for all
using (user_id = auth.uid())
with check (
  user_id = auth.uid()
  and (
    client_id is null
    or exists (
      select 1 from public.clients c
      where c.id = client_id and c.user_id = auth.uid()
    )
  )
);

create policy "tasks are owned by auth user"
on public.tasks for all
using (user_id = auth.uid())
with check (user_id = auth.uid());

create policy "project tasks follow project owner"
on public.project_tasks for all
using (
  exists (
    select 1 from public.projects p
    where p.id = project_id and p.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1 from public.projects p
    where p.id = project_id and p.user_id = auth.uid()
  )
  and exists (
    select 1 from public.tasks t
    where t.id = task_id and t.user_id = auth.uid()
  )
);

create policy "time entries are owned by auth user"
on public.time_entries for all
using (user_id = auth.uid())
with check (
  user_id = auth.uid()
  and exists (
    select 1 from public.projects p
    where p.id = project_id and p.user_id = auth.uid()
  )
  and exists (
    select 1 from public.tasks t
    where t.id = task_id and t.user_id = auth.uid()
  )
);

create policy "expenses are owned by auth user"
on public.expenses for all
using (user_id = auth.uid())
with check (
  user_id = auth.uid()
  and exists (
    select 1 from public.projects p
    where p.id = project_id and p.user_id = auth.uid()
  )
);

create policy "activity log is owned by auth user"
on public.activity_log for all
using (user_id = auth.uid())
with check (user_id = auth.uid());

insert into storage.buckets (id, name, public)
values ('receipts', 'receipts', false)
on conflict (id) do nothing;

create policy "receipt objects are readable by owner"
on storage.objects for select
using (
  bucket_id = 'receipts'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "receipt objects are writable by owner"
on storage.objects for insert
with check (
  bucket_id = 'receipts'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "receipt objects are updatable by owner"
on storage.objects for update
using (
  bucket_id = 'receipts'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'receipts'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "receipt objects are deletable by owner"
on storage.objects for delete
using (
  bucket_id = 'receipts'
  and (storage.foldername(name))[1] = auth.uid()::text
);
