alter table public.feedback
  add column if not exists rating smallint check (rating is null or rating between 1 and 5);

alter table public.feedback
  add column if not exists wants_to_know text;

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

grant execute on function public.submit_feedback(uuid, integer, text, smallint, text) to anon, authenticated;

notify pgrst, 'reload schema';
