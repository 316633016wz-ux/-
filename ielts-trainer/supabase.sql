create table if not exists public.ielts_app_states (
  id text primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.ielts_app_states enable row level security;

drop policy if exists "anon can read ielts app states" on public.ielts_app_states;
drop policy if exists "anon can insert ielts app states" on public.ielts_app_states;
drop policy if exists "anon can update ielts app states" on public.ielts_app_states;

create policy "anon can read ielts app states"
on public.ielts_app_states
for select
to anon
using (true);

create policy "anon can insert ielts app states"
on public.ielts_app_states
for insert
to anon
with check (true);

create policy "anon can update ielts app states"
on public.ielts_app_states
for update
to anon
using (true)
with check (true);
