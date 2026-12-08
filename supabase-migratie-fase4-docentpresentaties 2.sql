create table if not exists public.teacher_presentations (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data jsonb not null,
  base_hash text,
  updated_at timestamptz not null default now(),
  constraint teacher_presentations_grootte check (octet_length(data::text) <= 2000000)
);

alter table public.teacher_presentations enable row level security;

drop policy if exists teacher_presentations_select on public.teacher_presentations;
drop policy if exists teacher_presentations_insert on public.teacher_presentations;
drop policy if exists teacher_presentations_update on public.teacher_presentations;
drop policy if exists teacher_presentations_delete on public.teacher_presentations;

create policy teacher_presentations_select on public.teacher_presentations
  for select to authenticated using (user_id = auth.uid());

create policy teacher_presentations_insert on public.teacher_presentations
  for insert to authenticated with check (user_id = auth.uid());

create policy teacher_presentations_update on public.teacher_presentations
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy teacher_presentations_delete on public.teacher_presentations
  for delete to authenticated using (user_id = auth.uid());

revoke all on public.teacher_presentations from anon;
grant select, insert, update, delete on public.teacher_presentations to authenticated;

notify pgrst, 'reload schema';
