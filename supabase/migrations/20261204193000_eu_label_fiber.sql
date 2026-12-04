-- European nutrition labels declare carbohydrate without fiber.
-- Updates only lesson l1-lesson-4 and the nivel-1 exam id lists.
-- Does not reseed, and does not change foods, attempts, progress, or other lessons.
-- Exercise prompts stay in the application bundle. The retired prompts remain
-- there so an old attempt id still resolves.
--
-- Apply only after the application that contains ex-l1-4-eu-label-carbs and
-- n1-ex10-eu-label is deployed. Do not run a general content seed.

update public.lessons as lesson
set
  title = 'Fibra en el etiquetado europeo',
  summary = 'En una etiqueta europea la fibra no está dentro de los hidratos declarados. Migajas no la resta otra vez. El ejemplo es hipotético y no cambia las fichas del catálogo.',
  steps = (
    select coalesce(jsonb_agg(
      case step->>'id'
        when 'l1-lesson-4-s2' then step || jsonb_build_object(
          'title', 'La etiqueta europea ya separa la fibra',
          'body', 'En el etiquetado europeo, la línea «hidratos de carbono» no incluye la fibra. La fibra va en su propia línea. Restar esa fibra de los hidratos ya declarados los cuenta de menos. Migajas cuenta los hidratos declarados.'
        )
        when 'l1-lesson-4-s3' then (step - 'foodId') || jsonb_build_object(
          'title', 'Ejemplo hipotético de etiqueta',
          'body', 'Etiqueta europea hipotética, por 100 g: hidratos de carbono 40 g y fibra 8 g. Si comes 100 g, cuentas 40 g de hidratos declarados. No calcules 40 − 8. No es la ficha de ningún alimento del catálogo.'
        )
        when 'l1-lesson-4-s4' then step || jsonb_build_object(
          'title', 'Qué cuenta Migajas',
          'body', 'Con una etiqueta europea contamos los hidratos declarados y no volvemos a descontar la fibra. Si tu equipo de salud te da otra pauta para tu caso, sigue esa pauta. Las fichas del catálogo siguen pendientes de revisión profesional y esta lección no les asigna una cifra nueva.'
        )
        when 'l1-lesson-4-practice' then step || jsonb_build_object(
          'exerciseId', 'ex-l1-4-eu-label-carbs'
        )
        else step
      end
      order by ord
    ), '[]'::jsonb)
    from jsonb_array_elements(lesson.steps) with ordinality as item(step, ord)
  ),
  updated_at = now()
where lesson.id = 'l1-lesson-4';

update public.level_exams as exam
set
  pool_exercise_ids = (
    select coalesce(jsonb_agg(to_jsonb(mapped.value) order by mapped.ord), '[]'::jsonb)
    from (
      select value, min(ord) as ord
      from (
        select
          case item.value
            when 'ex-l1-4-fiber-net-carbs' then 'ex-l1-4-eu-label-carbs'
            when 'n1-ex10' then 'n1-ex10-eu-label'
            else item.value
          end as value,
          item.ord
        from jsonb_array_elements_text(exam.pool_exercise_ids) with ordinality as item(value, ord)
      ) as replaced
      group by value
    ) as mapped
  ),
  exercise_ids = (
    select coalesce(jsonb_agg(to_jsonb(mapped.value) order by mapped.ord), '[]'::jsonb)
    from (
      select value, min(ord) as ord
      from (
        select
          case item.value
            when 'ex-l1-4-fiber-net-carbs' then 'ex-l1-4-eu-label-carbs'
            when 'n1-ex10' then 'n1-ex10-eu-label'
            else item.value
          end as value,
          item.ord
        from jsonb_array_elements_text(exam.exercise_ids) with ordinality as item(value, ord)
      ) as replaced
      group by value
    ) as mapped
  ),
  updated_at = now()
where exam.level_id = 'nivel-1'
  and (
    exam.pool_exercise_ids @> '["ex-l1-4-fiber-net-carbs"]'::jsonb
    or exam.pool_exercise_ids @> '["n1-ex10"]'::jsonb
    or exam.exercise_ids @> '["ex-l1-4-fiber-net-carbs"]'::jsonb
    or exam.exercise_ids @> '["n1-ex10"]'::jsonb
  );

do $$
declare
  lesson_ok boolean;
  exam_ok boolean;
begin
  if exists (select 1 from public.lessons where id = 'l1-lesson-4') then
    select exists (
      select 1
      from public.lessons as lesson
      cross join lateral jsonb_array_elements(lesson.steps) as step
      where lesson.id = 'l1-lesson-4'
        and step->>'id' = 'l1-lesson-4-s3'
        and not (step ? 'foodId')
        and step->>'body' like '%cuentas 40 g de hidratos declarados%'
        and step->>'body' not like '%raciones%'
    ) into lesson_ok;

    if lesson_ok is not true then
      raise exception 'eu label fiber lesson was not updated';
    end if;
  end if;

  if exists (select 1 from public.level_exams where level_id = 'nivel-1') then
    select
      jsonb_array_length(pool_exercise_ids) = 15
      and questions_per_exam = 5
      and pool_exercise_ids = exercise_ids
      and pool_exercise_ids @> '["ex-l1-4-eu-label-carbs","n1-ex10-eu-label"]'::jsonb
      and not (pool_exercise_ids @> '["ex-l1-4-fiber-net-carbs"]'::jsonb)
      and not (pool_exercise_ids @> '["n1-ex10"]'::jsonb)
    into exam_ok
    from public.level_exams
    where level_id = 'nivel-1';

    if exam_ok is not true then
      raise exception 'nivel-1 exam pool was not updated safely';
    end if;
  end if;
end $$;
