alter table public.classes add column if not exists deleted_at timestamptz;
create index if not exists classes_deleted_at_idx on public.classes (deleted_at) where deleted_at is not null;

alter table public.students add column if not exists first_name text;
alter table public.students add column if not exists initials text not null default '';

update public.students
set first_name = left(btrim(split_part(name, ' ', 1)), 20),
    initials = upper(left(regexp_replace(btrim(substr(name, char_length(split_part(name, ' ', 1)) + 1)), '[^[:alpha:]]', '', 'g'), 3))
where first_name is null;

alter table public.students alter column first_name set not null;
alter table public.students drop constraint if exists students_initials_check;
alter table public.students add constraint students_initials_check check (initials ~ '^[[:alpha:]]{0,3}$');

alter table public.game_results add column if not exists duration_seconds integer
  check (duration_seconds is null or duration_seconds between 0 and 86400);

create table public.student_progress (
  student_id uuid primary key references public.students (id) on delete cascade,
  last_lesson smallint check (last_lesson between 1 and 99),
  last_section text check (last_section ~ '^[a-z0-9-]{1,60}$'),
  updated_at timestamptz not null default now()
);

create table public.viewed_pages (
  student_id uuid not null references public.students (id) on delete cascade,
  page_key text not null check (page_key ~ '^[a-z0-9/_.-]{1,200}$'),
  viewed_at timestamptz not null default now(),
  primary key (student_id, page_key)
);

create table public.section_access (
  class_id uuid not null references public.classes (id) on delete cascade,
  lesson_number smallint not null check (lesson_number between 1 and 99),
  section_slug text not null check (section_slug ~ '^[a-z0-9-]{1,60}$'),
  is_open boolean not null,
  primary key (class_id, lesson_number, section_slug)
);

create table public.lesson_completion (
  student_id uuid not null references public.students (id) on delete cascade,
  lesson_number smallint not null check (lesson_number between 1 and 99),
  sections_done smallint not null check (sections_done >= 0),
  sections_total smallint not null check (sections_total >= 0),
  completed_at timestamptz not null default now(),
  primary key (student_id, lesson_number)
);

create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  lesson_number smallint not null check (lesson_number between 1 and 99),
  message text not null check (char_length(btrim(message)) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index feedback_student_id_idx on public.feedback (student_id);

create table public.bug_reports (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid default auth.uid() references auth.users (id) on delete set null,
  page text not null check (char_length(btrim(page)) between 1 and 200),
  what_happened text not null check (char_length(btrim(what_happened)) between 1 and 200),
  description text not null check (char_length(btrim(description)) between 1 and 2000),
  reporter_name text check (reporter_name is null or char_length(reporter_name) <= 80),
  created_at timestamptz not null default now()
);

create function public.is_class_owner(p_class_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.classes c
    where c.id = p_class_id and c.teacher_id = auth.uid() and c.deleted_at is null
  );
$$;

create function public.owns_student(p_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.students s
    join public.classes c on c.id = s.class_id
    where s.id = p_student_id and c.teacher_id = auth.uid() and c.deleted_at is null
  );
$$;

create function public.schone_voornaam(p_tekst text)
returns text
language sql
immutable
as $$
  select btrim(regexp_replace(coalesce(p_tekst, ''), '\s+', ' ', 'g'));
$$;

create function public.schone_initialen(p_tekst text)
returns text
language sql
immutable
as $$
  select upper(left(regexp_replace(coalesce(p_tekst, ''), '[^[:alpha:]]', '', 'g'), 3));
$$;

alter table public.student_progress enable row level security;
alter table public.viewed_pages enable row level security;
alter table public.section_access enable row level security;
alter table public.lesson_completion enable row level security;
alter table public.feedback enable row level security;
alter table public.bug_reports enable row level security;

revoke all on public.student_progress, public.viewed_pages, public.section_access,
  public.lesson_completion, public.feedback, public.bug_reports from anon, authenticated;

grant select on public.student_progress, public.viewed_pages, public.section_access,
  public.lesson_completion, public.feedback, public.bug_reports to authenticated;
grant insert (page, what_happened, description, reporter_name) on public.bug_reports to authenticated;
revoke delete on public.classes from authenticated;

drop policy if exists "eigen klassen lezen" on public.classes;
drop policy if exists "eigen klassen aanpassen" on public.classes;
drop policy if exists "eigen klassen verwijderen" on public.classes;
drop policy if exists "leerlingen van eigen klassen lezen" on public.students;
drop policy if exists "leerlingen van eigen klassen verwijderen" on public.students;
drop policy if exists "resultaten van eigen klassen lezen" on public.game_results;

create policy "eigen klassen lezen" on public.classes
  for select to authenticated
  using (teacher_id = auth.uid() and deleted_at is null);

create policy "eigen klassen aanpassen" on public.classes
  for update to authenticated
  using (teacher_id = auth.uid() and deleted_at is null)
  with check (teacher_id = auth.uid() and deleted_at is null);

create policy "leerlingen van eigen klassen lezen" on public.students
  for select to authenticated
  using (public.is_class_owner(class_id));

create policy "leerlingen van eigen klassen verwijderen" on public.students
  for delete to authenticated
  using (public.is_class_owner(class_id));

create policy "resultaten van eigen klassen lezen" on public.game_results
  for select to authenticated
  using (public.owns_student(student_id));

create policy "voortgang van eigen klassen lezen" on public.student_progress
  for select to authenticated
  using (public.owns_student(student_id));

create policy "bekeken paginas van eigen klassen lezen" on public.viewed_pages
  for select to authenticated
  using (public.owns_student(student_id));

create policy "onderdeeltoegang van eigen klassen lezen" on public.section_access
  for select to authenticated
  using (public.is_class_owner(class_id));

create policy "afgeronde lessen van eigen klassen lezen" on public.lesson_completion
  for select to authenticated
  using (public.owns_student(student_id));

create policy "feedback lezen" on public.feedback
  for select to authenticated
  using (public.owns_student(student_id) or public.is_admin());

create policy "foutmeldingen toevoegen" on public.bug_reports
  for insert to authenticated
  with check (teacher_id = auth.uid());

create policy "foutmeldingen lezen" on public.bug_reports
  for select to authenticated
  using (teacher_id = auth.uid() or public.is_admin());

drop function if exists public.create_student(text, text);
drop function if exists public.save_game_result(uuid, integer, text, integer, integer);

create or replace function public.student_access_level(p_student_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select c.access_level
  from public.students s
  join public.classes c on c.id = s.class_id
  where s.id = p_student_id and c.deleted_at is null;
$$;

create or replace function public.check_code(p_code text)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select k.name from public.classes k
  where k.code = upper(btrim(p_code)) and k.deleted_at is null;
$$;

create or replace function public.get_student_session(p_student_id uuid)
returns table (student_name text, class_name text, access_level text)
language sql
stable
security definer
set search_path = public
as $$
  select s.name, c.name, c.access_level
  from public.students s
  join public.classes c on c.id = s.class_id
  where s.id = p_student_id and c.deleted_at is null;
$$;

create function public.create_student(p_code text, p_first_name text, p_initials text default '')
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  klas public.classes;
  voornaam text := public.schone_voornaam(p_first_name);
  initialen text := public.schone_initialen(p_initials);
  bestaand integer;
  weergave text;
  nieuwe public.students;
begin
  select * into klas from public.classes k
  where k.code = upper(btrim(p_code)) and k.deleted_at is null;
  if not found then
    raise exception 'ongeldige_code';
  end if;

  if char_length(voornaam) not between 1 and 20 or voornaam !~ '^[[:alpha:]][[:alpha:] ''’-]*$' then
    raise exception 'ongeldige_naam';
  end if;

  select count(*) into bestaand from public.students s
  where s.class_id = klas.id and lower(s.first_name) = lower(voornaam);

  if bestaand = 0 then
    initialen := '';
  elsif initialen = '' then
    raise exception 'initialen_nodig';
  elsif exists (
    select 1 from public.students s
    where s.class_id = klas.id and lower(s.first_name) = lower(voornaam) and upper(s.initials) = initialen
  ) then
    raise exception 'initialen_bestaan';
  end if;

  weergave := voornaam || case when initialen <> '' then ' ' || initialen || '.' else '' end;

  insert into public.students (class_id, name, first_name, initials)
  values (klas.id, weergave, voornaam, initialen)
  returning * into nieuwe;

  return jsonb_build_object('student_id', nieuwe.id, 'class_id', nieuwe.class_id);
end;
$$;

create function public.login_student(p_code text, p_first_name text, p_initials text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  klas public.classes;
  voornaam text := public.schone_voornaam(p_first_name);
  initialen text := case when p_initials is null then null else public.schone_initialen(p_initials) end;
  aantal integer;
  gevonden public.students;
  opties jsonb;
begin
  select * into klas from public.classes k
  where k.code = upper(btrim(p_code)) and k.deleted_at is null;
  if not found then
    return jsonb_build_object('status', 'code_onbekend');
  end if;

  select count(*) into aantal from public.students s
  where s.class_id = klas.id and lower(s.first_name) = lower(voornaam);

  if aantal = 0 then
    return jsonb_build_object('status', 'niet_gevonden');
  end if;

  if initialen is null and aantal > 1 then
    select jsonb_agg(jsonb_build_object('initialen', s.initials, 'label', s.name) order by s.initials)
    into opties
    from public.students s
    where s.class_id = klas.id and lower(s.first_name) = lower(voornaam);
    return jsonb_build_object('status', 'kies', 'opties', opties);
  end if;

  if initialen is null then
    select * into gevonden from public.students s
    where s.class_id = klas.id and lower(s.first_name) = lower(voornaam)
    limit 1;
  else
    select * into gevonden from public.students s
    where s.class_id = klas.id and lower(s.first_name) = lower(voornaam) and upper(s.initials) = initialen
    limit 1;
  end if;

  if not found then
    return jsonb_build_object('status', 'niet_gevonden');
  end if;

  return jsonb_build_object('status', 'ok', 'student_id', gevonden.id, 'class_id', gevonden.class_id);
end;
$$;

create function public.get_all_lessons(p_student_id uuid)
returns table (lesson_number smallint, title text, unlocked boolean)
language sql
stable
security definer
set search_path = public
as $$
  select l.lesson_number,
         l.title,
         l.lesson_number <= public.lessons_allowed(public.student_access_level(p_student_id))
  from public.lesson_content l
  where public.student_access_level(p_student_id) is not null
  order by l.lesson_number;
$$;

create function public.get_section_access(p_student_id uuid, p_lesson_number integer)
returns table (section_slug text, is_open boolean)
language sql
stable
security definer
set search_path = public
as $$
  select a.section_slug, a.is_open
  from public.section_access a
  join public.students s on s.class_id = a.class_id
  where s.id = p_student_id and a.lesson_number = p_lesson_number;
$$;

create function public.set_section_access(p_class_id uuid, p_lesson_number integer, p_section_slug text, p_open boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_class_owner(p_class_id) then
    raise exception 'klas_niet_gevonden';
  end if;

  insert into public.section_access (class_id, lesson_number, section_slug, is_open)
  values (p_class_id, p_lesson_number, p_section_slug, p_open)
  on conflict (class_id, lesson_number, section_slug) do update set is_open = excluded.is_open;
end;
$$;

create function public.get_student_progress(p_student_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  voortgang public.student_progress;
  bekeken jsonb;
  spellen jsonb;
  afgerond jsonb;
begin
  if public.student_access_level(p_student_id) is null then
    return null;
  end if;

  select * into voortgang from public.student_progress p where p.student_id = p_student_id;

  select coalesce(jsonb_agg(v.page_key order by v.viewed_at), '[]'::jsonb)
  into bekeken from public.viewed_pages v where v.student_id = p_student_id;

  select coalesce(jsonb_agg(jsonb_build_object(
           'game_id', g.game_id,
           'lesson_number', g.lesson_number,
           'plays', g.plays,
           'best_score', g.best_score,
           'max_score', g.max_score,
           'best_time', g.best_time,
           'last_score', g.last_score,
           'last_time', g.last_time
         )), '[]'::jsonb)
  into spellen
  from (
    select r.game_id,
           max(r.lesson_number) as lesson_number,
           count(*) as plays,
           max(r.score) as best_score,
           max(r.max_score) as max_score,
           min(r.duration_seconds) as best_time,
           (array_agg(r.score order by r.created_at desc))[1] as last_score,
           (array_agg(r.duration_seconds order by r.created_at desc))[1] as last_time
    from public.game_results r
    where r.student_id = p_student_id
    group by r.game_id
  ) g;

  select coalesce(jsonb_agg(jsonb_build_object(
           'lesson_number', c.lesson_number,
           'sections_done', c.sections_done,
           'sections_total', c.sections_total
         )), '[]'::jsonb)
  into afgerond from public.lesson_completion c where c.student_id = p_student_id;

  return jsonb_build_object(
    'last_lesson', voortgang.last_lesson,
    'last_section', voortgang.last_section,
    'viewed', bekeken,
    'games', spellen,
    'completions', afgerond
  );
end;
$$;

create function public.record_visit(p_student_id uuid, p_lesson_number integer, p_section_slug text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.student_access_level(p_student_id) is null then
    raise exception 'ongeldige_leerling';
  end if;

  insert into public.student_progress (student_id, last_lesson, last_section, updated_at)
  values (p_student_id, p_lesson_number, p_section_slug, now())
  on conflict (student_id) do update
    set last_lesson = excluded.last_lesson,
        last_section = excluded.last_section,
        updated_at = now();

  insert into public.viewed_pages (student_id, page_key)
  values (p_student_id, 'les' || p_lesson_number || '/' || p_section_slug)
  on conflict do nothing;
end;
$$;

create function public.record_view(p_student_id uuid, p_page_key text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.student_access_level(p_student_id) is null then
    raise exception 'ongeldige_leerling';
  end if;

  insert into public.viewed_pages (student_id, page_key)
  values (p_student_id, p_page_key)
  on conflict do nothing;
end;
$$;

create function public.complete_lesson(p_student_id uuid, p_lesson_number integer, p_sections_done integer, p_sections_total integer)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.student_access_level(p_student_id) is null then
    raise exception 'ongeldige_leerling';
  end if;

  insert into public.lesson_completion (student_id, lesson_number, sections_done, sections_total)
  values (p_student_id, p_lesson_number, p_sections_done, p_sections_total)
  on conflict (student_id, lesson_number) do update
    set sections_total = excluded.sections_total,
        completed_at = case
          when excluded.sections_done > public.lesson_completion.sections_done then now()
          else public.lesson_completion.completed_at
        end,
        sections_done = greatest(public.lesson_completion.sections_done, excluded.sections_done);
end;
$$;

create function public.save_game_result(
  p_student_id uuid,
  p_lesson_number integer,
  p_game_id text,
  p_score integer,
  p_max_score integer,
  p_duration_seconds integer default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  niveau text := public.student_access_level(p_student_id);
begin
  if niveau is null then
    raise exception 'ongeldige_leerling';
  end if;

  if p_lesson_number > public.lessons_allowed(niveau) then
    raise exception 'geen_toegang';
  end if;

  insert into public.game_results (student_id, lesson_number, game_id, score, max_score, duration_seconds)
  values (p_student_id, p_lesson_number, p_game_id, p_score, p_max_score, p_duration_seconds);
end;
$$;

create function public.submit_feedback(p_student_id uuid, p_lesson_number integer, p_message text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.student_access_level(p_student_id) is null then
    raise exception 'ongeldige_leerling';
  end if;

  if (select count(*) from public.feedback f
      where f.student_id = p_student_id and f.created_at > now() - interval '1 day') >= 10 then
    raise exception 'te_vaak';
  end if;

  insert into public.feedback (student_id, lesson_number, message)
  values (p_student_id, p_lesson_number, btrim(p_message));
end;
$$;

create function public.purge_deleted_classes()
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.classes where deleted_at is not null and deleted_at < now() - interval '30 days';
$$;

create function public.delete_class(p_class_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'niet_ingelogd';
  end if;

  update public.classes
  set deleted_at = now()
  where id = p_class_id and teacher_id = auth.uid() and deleted_at is null;

  if not found then
    raise exception 'klas_niet_gevonden';
  end if;
end;
$$;

create or replace function public.create_class(p_name text, p_access_level text)
returns public.classes
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  nieuwe public.classes;
begin
  if auth.uid() is null then
    raise exception 'niet_ingelogd';
  end if;

  perform public.purge_deleted_classes();

  loop
    begin
      insert into public.classes (teacher_id, name, code, access_level)
      values (auth.uid(), btrim(p_name), public.generate_class_code(), p_access_level)
      returning * into nieuwe;
      return nieuwe;
    exception when unique_violation then
      null;
    end;
  end loop;
end;
$$;

create or replace function public.regenerate_class_code(p_class_id uuid)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  nieuwe_code text;
begin
  if auth.uid() is null then
    raise exception 'niet_ingelogd';
  end if;

  loop
    begin
      update public.classes
      set code = public.generate_class_code()
      where id = p_class_id and teacher_id = auth.uid() and deleted_at is null
      returning code into nieuwe_code;

      if not found then
        raise exception 'klas_niet_gevonden';
      end if;

      return nieuwe_code;
    exception when unique_violation then
      null;
    end;
  end loop;
end;
$$;

revoke execute on all functions in schema public from public, anon, authenticated;

grant execute on function public.check_code(text) to anon, authenticated;
grant execute on function public.create_student(text, text, text) to anon, authenticated;
grant execute on function public.login_student(text, text, text) to anon, authenticated;
grant execute on function public.get_student_session(uuid) to anon, authenticated;
grant execute on function public.get_lessons(uuid) to anon, authenticated;
grant execute on function public.get_all_lessons(uuid) to anon, authenticated;
grant execute on function public.get_lesson(uuid, integer) to anon, authenticated;
grant execute on function public.get_articles(uuid) to anon, authenticated;
grant execute on function public.get_article(uuid, text) to anon, authenticated;
grant execute on function public.search_content(uuid, text) to anon, authenticated;
grant execute on function public.get_section_access(uuid, integer) to anon, authenticated;
grant execute on function public.get_student_progress(uuid) to anon, authenticated;
grant execute on function public.record_visit(uuid, integer, text) to anon, authenticated;
grant execute on function public.record_view(uuid, text) to anon, authenticated;
grant execute on function public.complete_lesson(uuid, integer, integer, integer) to anon, authenticated;
grant execute on function public.save_game_result(uuid, integer, text, integer, integer, integer) to anon, authenticated;
grant execute on function public.submit_feedback(uuid, integer, text) to anon, authenticated;
grant execute on function public.create_class(text, text) to authenticated;
grant execute on function public.regenerate_class_code(uuid) to authenticated;
grant execute on function public.delete_class(uuid) to authenticated;
grant execute on function public.set_section_access(uuid, integer, text, boolean) to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_class_owner(uuid) to authenticated;
grant execute on function public.owns_student(uuid) to authenticated;

update public.lesson_content
set title = 'Les 1: Het zonnestelsel'
where lesson_number = 1 and title like '%Lorem ipsum%';
