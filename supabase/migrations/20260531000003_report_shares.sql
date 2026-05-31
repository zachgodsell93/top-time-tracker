create table public.report_shares (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  token text not null unique default translate(rtrim(encode(gen_random_bytes(18), 'base64'), '='), '+/', '-_'),
  name text not null default 'Client report',
  filters jsonb not null,
  options jsonb not null default '{"hours_mode":"rounded","include_amounts":true,"include_expenses":true}'::jsonb,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint report_shares_filters_object check (jsonb_typeof(filters) = 'object'),
  constraint report_shares_options_object check (jsonb_typeof(options) = 'object')
);

create index report_shares_user_created_idx
  on public.report_shares(user_id, created_at desc);

create index report_shares_token_idx
  on public.report_shares(token)
  where revoked_at is null;

create trigger set_report_shares_updated_at
before update on public.report_shares
for each row execute function public.set_updated_at();

alter table public.report_shares enable row level security;

create policy "report shares are owned by auth user"
on public.report_shares for all
using (user_id = auth.uid())
with check (user_id = auth.uid());
