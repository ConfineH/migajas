-- Remove five exam ids whose stated grams disagree with the catalog card.
-- Does not change food rows, lessons, attempts, profiles, intake, or carb figures.
-- Does not insert a replacement question. An in-progress session keeps the
-- ids it already drew; the app still resolves those prompts.
--
-- The public read of foods stays granted. One id is left out of that read:
-- es-patata-asada. The row stays, so an old intake entry can still point at it.
-- service_role bypasses row security, which is how the admin review reads it.
-- No other food, and no other privilege, changes.

update public.level_exams as exam
set
  pool_exercise_ids = (
    select coalesce(jsonb_agg(to_jsonb(value) order by ord), '[]'::jsonb)
    from jsonb_array_elements_text(exam.pool_exercise_ids) with ordinality as item(value, ord)
    where value not in (
      'n2-ex4',
      'n3-ex6',
      'n3-ex11',
      'n4-ex5',
      'n4-ex6'
    )
  ),
  exercise_ids = (
    select coalesce(jsonb_agg(to_jsonb(value) order by ord), '[]'::jsonb)
    from jsonb_array_elements_text(exam.exercise_ids) with ordinality as item(value, ord)
    where value not in (
      'n2-ex4',
      'n3-ex6',
      'n3-ex11',
      'n4-ex5',
      'n4-ex6'
    )
  ),
  updated_at = now()
where exam.level_id in ('nivel-2', 'nivel-3', 'nivel-4');

do $$
declare
  short_level text;
begin
  select exam.level_id into short_level
  from public.level_exams as exam
  where exam.level_id in ('nivel-2', 'nivel-3', 'nivel-4')
    and (
      jsonb_array_length(exam.pool_exercise_ids) < exam.questions_per_exam
      or exam.pool_exercise_ids <> exam.exercise_ids
    )
  limit 1;

  if short_level is not null then
    raise exception 'withheld exam pool is shorter than the draw for %', short_level;
  end if;
end $$;

drop policy if exists "Public read foods" on public.foods;

create policy "Public read foods"
  on public.foods for select
  to anon, authenticated
  using (id is distinct from 'es-patata-asada');
