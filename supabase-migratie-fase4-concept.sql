create table if not exists public.presentation_concept (
  id smallint primary key default 1 check (id = 1),
  data jsonb not null,
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now(),
  constraint presentation_concept_grootte check (octet_length(data::text) <= 2000000)
);

create table if not exists public.presentation_versions (
  id bigint generated always as identity primary key,
  data jsonb not null,
  label text not null default '',
  published_by uuid references auth.users (id) on delete set null,
  published_by_email text not null default '',
  published_at timestamptz not null default now(),
  constraint presentation_versions_grootte check (octet_length(data::text) <= 2000000)
);

create table if not exists public.presentation_proposals (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  email text not null default '',
  toelichting text not null default '',
  updated_at timestamptz not null default now(),
  constraint presentation_proposals_grootte check (octet_length(data::text) <= 2000000)
);

create table if not exists public.teacher_notes (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint teacher_notes_grootte check (octet_length(data::text) <= 200000)
);

alter table public.presentation_default add column if not exists published_at timestamptz;

alter table public.presentation_concept enable row level security;
alter table public.presentation_versions enable row level security;
alter table public.presentation_proposals enable row level security;
alter table public.teacher_notes enable row level security;

drop policy if exists presentation_concept_admin on public.presentation_concept;
drop policy if exists presentation_versions_select on public.presentation_versions;
drop policy if exists presentation_versions_delete on public.presentation_versions;
drop policy if exists presentation_proposals_select on public.presentation_proposals;
drop policy if exists presentation_proposals_insert on public.presentation_proposals;
drop policy if exists presentation_proposals_update on public.presentation_proposals;
drop policy if exists presentation_proposals_delete on public.presentation_proposals;
drop policy if exists teacher_notes_eigen on public.teacher_notes;
drop policy if exists presentation_default_insert on public.presentation_default;
drop policy if exists presentation_default_update on public.presentation_default;
drop policy if exists presentation_default_delete on public.presentation_default;

create policy presentation_concept_admin on public.presentation_concept
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy presentation_versions_select on public.presentation_versions
  for select to authenticated using (public.is_admin());

create policy presentation_versions_delete on public.presentation_versions
  for delete to authenticated using (public.is_admin());

create policy presentation_proposals_select on public.presentation_proposals
  for select to authenticated using (user_id = auth.uid() or public.is_admin());

create policy presentation_proposals_insert on public.presentation_proposals
  for insert to authenticated with check (user_id = auth.uid());

create policy presentation_proposals_update on public.presentation_proposals
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy presentation_proposals_delete on public.presentation_proposals
  for delete to authenticated using (user_id = auth.uid() or public.is_admin());

create policy teacher_notes_eigen on public.teacher_notes
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

revoke all on public.presentation_concept from anon;
revoke all on public.presentation_versions from anon;
revoke all on public.presentation_proposals from anon;
revoke all on public.teacher_notes from anon;
grant select, insert, update, delete on public.presentation_concept to authenticated;
grant select, delete on public.presentation_versions to authenticated;
grant select, insert, update, delete on public.presentation_proposals to authenticated;
grant select, insert, update, delete on public.teacher_notes to authenticated;
revoke insert, update, delete on public.presentation_default from authenticated;
grant select on public.presentation_default to authenticated;

create or replace function public.publish_presentation(p_label text default '')
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare
  v_data jsonb;
  v_email text;
  v_nu timestamptz := now();
begin
  if not public.is_admin() then
    raise exception 'Alleen beheerders mogen publiceren';
  end if;

  select data into v_data from public.presentation_concept where id = 1;
  if v_data is null then
    raise exception 'Er is geen concept om te publiceren';
  end if;

  select email into v_email from auth.users where id = auth.uid();

  insert into public.presentation_default (id, data, updated_by, updated_at, published_at)
  values (1, v_data, auth.uid(), v_nu, v_nu)
  on conflict (id) do update
    set data = excluded.data,
        updated_by = excluded.updated_by,
        updated_at = excluded.updated_at,
        published_at = excluded.published_at;

  insert into public.presentation_versions (data, label, published_by, published_by_email, published_at)
  values (v_data, left(coalesce(p_label, ''), 120), auth.uid(), coalesce(v_email, ''), v_nu);

  delete from public.presentation_versions
  where id in (
    select id from public.presentation_versions order by published_at desc, id desc offset 40
  );

  return v_nu;
end;
$$;

revoke all on function public.publish_presentation(text) from public, anon;
grant execute on function public.publish_presentation(text) to authenticated;

notify pgrst, 'reload schema';
