create table if not exists public.presentation_default (
  id smallint primary key default 1 check (id = 1),
  data jsonb not null,
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now(),
  constraint presentation_default_grootte check (octet_length(data::text) <= 2000000)
);

alter table public.presentation_default enable row level security;

drop policy if exists presentation_default_select on public.presentation_default;
drop policy if exists presentation_default_insert on public.presentation_default;
drop policy if exists presentation_default_update on public.presentation_default;
drop policy if exists presentation_default_delete on public.presentation_default;

create policy presentation_default_select on public.presentation_default
  for select to authenticated using (true);

create policy presentation_default_insert on public.presentation_default
  for insert to authenticated with check (public.is_admin());

create policy presentation_default_update on public.presentation_default
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

create policy presentation_default_delete on public.presentation_default
  for delete to authenticated using (public.is_admin());

revoke all on public.presentation_default from anon;
grant select, insert, update, delete on public.presentation_default to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'presentatie-media',
  'presentatie-media',
  true,
  20971520,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml', 'video/mp4']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists presentatie_media_lezen on storage.objects;
drop policy if exists presentatie_media_toevoegen on storage.objects;
drop policy if exists presentatie_media_verwijderen on storage.objects;

create policy presentatie_media_lezen on storage.objects
  for select to authenticated
  using (bucket_id = 'presentatie-media' and (storage.foldername(name))[1] = auth.uid()::text);

create policy presentatie_media_toevoegen on storage.objects
  for insert to authenticated
  with check (bucket_id = 'presentatie-media' and (storage.foldername(name))[1] = auth.uid()::text);

create policy presentatie_media_verwijderen on storage.objects
  for delete to authenticated
  using (bucket_id = 'presentatie-media' and (storage.foldername(name))[1] = auth.uid()::text);

notify pgrst, 'reload schema';
