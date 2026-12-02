alter table public.bug_reports
  add column if not exists forwarded boolean not null default false,
  add column if not exists forwarded_at timestamptz;

alter table public.feedback
  add column if not exists rating smallint check (rating is null or rating between 1 and 5),
  add column if not exists wants_to_know text check (wants_to_know is null or char_length(wants_to_know) <= 500),
  add column if not exists forwarded boolean not null default false,
  add column if not exists forwarded_at timestamptz;

create index if not exists game_results_game_id_idx on public.game_results (game_id);
create index if not exists feedback_created_at_idx on public.feedback (created_at desc);
create index if not exists bug_reports_created_at_idx on public.bug_reports (created_at desc);

drop function if exists public.submit_feedback(uuid, integer, text);
drop function if exists public.submit_feedback(uuid, integer, text, smallint);
drop function if exists public.submit_feedback(uuid, integer, text, smallint, text);

create function public.submit_feedback(
  p_student_id uuid,
  p_lesson_number integer,
  p_message text,
  p_rating smallint default null,
  p_wants_to_know text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.student_access_level(p_student_id) is null then
    raise exception 'ongeldige_leerling';
  end if;

  if p_rating is not null and p_rating not between 1 and 5 then
    raise exception 'ongeldige_beoordeling';
  end if;

  if (select count(*) from public.feedback f
      where f.student_id = p_student_id and f.created_at > now() - interval '1 day') >= 10 then
    raise exception 'te_vaak';
  end if;

  insert into public.feedback (student_id, lesson_number, message, rating, wants_to_know)
  values (
    p_student_id,
    p_lesson_number,
    left(btrim(p_message), 500),
    p_rating,
    nullif(left(btrim(coalesce(p_wants_to_know, '')), 500), '')
  );
end;
$$;

create or replace function public.mark_forwarded(p_kind text, p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'niet_ingelogd';
  end if;

  if p_kind = 'feedback' then
    update public.feedback f
    set forwarded = true, forwarded_at = now()
    where f.id = p_id and (public.owns_student(f.student_id) or public.is_admin());
  elsif p_kind = 'bug' then
    update public.bug_reports b
    set forwarded = true, forwarded_at = now()
    where b.id = p_id and (b.teacher_id = auth.uid() or public.is_admin());
  else
    raise exception 'ongeldige_soort';
  end if;

  if not found then
    raise exception 'niet_gevonden';
  end if;
end;
$$;

create or replace function public.delete_class(p_class_id uuid)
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

  perform public.purge_deleted_classes();
end;
$$;

create or replace function public.rename_class(p_class_id uuid, p_name text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'niet_ingelogd';
  end if;

  if char_length(btrim(coalesce(p_name, ''))) not between 1 and 120 then
    raise exception 'ongeldige_naam';
  end if;

  update public.classes
  set name = btrim(p_name)
  where id = p_class_id and teacher_id = auth.uid() and deleted_at is null;

  if not found then
    raise exception 'klas_niet_gevonden';
  end if;
end;
$$;

revoke execute on function public.submit_feedback(uuid, integer, text, smallint, text) from public;
revoke execute on function public.mark_forwarded(text, uuid) from public, anon;
revoke execute on function public.delete_class(uuid) from public, anon;
revoke execute on function public.rename_class(uuid, text) from public, anon;
revoke execute on function public.purge_deleted_classes() from public, anon, authenticated;

grant execute on function public.submit_feedback(uuid, integer, text, smallint, text) to anon, authenticated;
grant execute on function public.mark_forwarded(text, uuid) to authenticated;
grant execute on function public.delete_class(uuid) to authenticated;
grant execute on function public.rename_class(uuid, text) to authenticated;

notify pgrst, 'reload schema';
