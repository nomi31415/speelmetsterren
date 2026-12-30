create table if not exists public.student_planets (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  settings jsonb not null check (jsonb_typeof(settings) = 'object' and octet_length(settings::text) <= 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists student_planets_naam_idx
  on public.student_planets (student_id, lower(btrim(name)));

create index if not exists student_planets_student_idx
  on public.student_planets (student_id, updated_at desc);

alter table public.student_planets enable row level security;

revoke all on public.student_planets from anon, authenticated;
grant select on public.student_planets to authenticated;

drop policy if exists "planeten van eigen klassen lezen" on public.student_planets;
create policy "planeten van eigen klassen lezen" on public.student_planets
  for select to authenticated
  using (public.owns_student(student_id));

drop function if exists public.list_planets(uuid);
create function public.list_planets(p_student_id uuid)
returns table (id uuid, name text, settings jsonb, updated_at timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select p.id, p.name, p.settings, p.updated_at
  from public.student_planets p
  where p.student_id = p_student_id
    and public.student_access_level(p_student_id) is not null
  order by p.updated_at desc;
$$;

drop function if exists public.save_planet(uuid, text, jsonb);
create function public.save_planet(p_student_id uuid, p_name text, p_settings jsonb)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_naam text := left(btrim(coalesce(p_name, '')), 40);
  v_id uuid;
begin
  if public.student_access_level(p_student_id) is null then
    raise exception 'ongeldige_leerling';
  end if;

  if char_length(v_naam) = 0 then
    raise exception 'ongeldige_naam';
  end if;

  if p_settings is null or jsonb_typeof(p_settings) <> 'object' or octet_length(p_settings::text) > 4000 then
    raise exception 'ongeldige_instellingen';
  end if;

  if not exists (
    select 1 from public.student_planets
    where student_id = p_student_id and lower(btrim(name)) = lower(v_naam)
  ) and (select count(*) from public.student_planets where student_id = p_student_id) >= 30 then
    raise exception 'verzameling_vol';
  end if;

  insert into public.student_planets (student_id, name, settings)
  values (p_student_id, v_naam, p_settings)
  on conflict (student_id, lower(btrim(name))) do update
    set settings = excluded.settings,
        updated_at = now()
  returning id into v_id;

  return v_id;
end;
$$;

drop function if exists public.delete_planet(uuid, uuid);
create function public.delete_planet(p_student_id uuid, p_planet_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.student_access_level(p_student_id) is null then
    raise exception 'ongeldige_leerling';
  end if;

  delete from public.student_planets
  where id = p_planet_id and student_id = p_student_id;
end;
$$;

grant execute on function public.list_planets(uuid) to anon, authenticated;
grant execute on function public.save_planet(uuid, text, jsonb) to anon, authenticated;
grant execute on function public.delete_planet(uuid, uuid) to anon, authenticated;

update public.lesson_content
set title = 'Les 2: Buitenaards leven'
where lesson_number = 2 and title like '%Lorem ipsum%';

notify pgrst, 'reload schema';
