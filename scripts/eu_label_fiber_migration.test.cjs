const fs = require("fs");
const path = require("path");
const { PGlite } = require("@electric-sql/pglite");

const migrationFile = path.join(
  __dirname,
  "../supabase/migrations/20261204193000_eu_label_fiber.sql",
);

const productionPool = [
  "ex-l1-1-basic-ration",
  "ex-l1-2-label-reading",
  "ex-l1-3-zero-carb-identify",
  "ex-l1-4-fiber-net-carbs",
  "ex-l1-5-fruit-bread-dairy",
  "n1-ex6",
  "n1-ex7",
  "n1-ex8",
  "n1-ex9",
  "n1-ex10",
  "n1-ex11",
  "n1-ex12",
  "n1-ex13",
  "n1-ex14",
  "n1-ex15",
];

function sqlText(value) {
  return `'${String(value).replaceAll("'", "''")}'`;
}

async function schema(db) {
  await db.exec(`
    create table public.lessons (
      id text primary key,
      level_id text,
      order_index integer,
      title text,
      summary text,
      steps jsonb not null,
      updated_at timestamptz
    );
    create table public.level_exams (
      level_id text primary key,
      title text,
      description text,
      exercise_ids jsonb not null,
      pool_exercise_ids jsonb not null,
      questions_per_exam integer,
      updated_at timestamptz
    );
    create table public.foods (
      id text primary key,
      carbs numeric
    );
    create table public.user_learning_state (
      user_id uuid primary key,
      progress jsonb,
      attempts jsonb
    );
  `);
}

async function loadFixture(db) {
  const steps = [
    {
      id: "l1-lesson-4-s1",
      type: "explanation",
      title: "¿Qué es la fibra?",
      body: "Es un tipo de carbohidrato que tu cuerpo no digiere. No sube la glucosa. La FEN recomienda 25-30 g de fibra al día.",
      sourceIds: ["fen"],
    },
    {
      id: "l1-lesson-4-s2",
      type: "explanation",
      title: "HC totales vs HC netos",
      body: "HC netos = HC totales − Fibra. Si la etiqueta separa la fibra, puedes restarla. Si no, usa los HC totales (más seguro).",
    },
    {
      id: "l1-lesson-4-s3",
      type: "example",
      title: "Ejemplo: pan integral",
      body: "100 g de pan integral = 45 g HC totales, 8 g fibra. HC netos = 37 g ≈ 3,7 raciones. Sin restar fibra = 4,5 raciones.",
      foodId: "pan-integral-100g",
    },
    {
      id: "l1-lesson-4-s4",
      type: "explanation",
      title: "Recomendación para Migajas",
      body: "Enseñamos HC totales (sin restar fibra) para simplificar.",
      sourceIds: ["migajas-fiber-policy"],
    },
    {
      id: "l1-lesson-4-practice",
      type: "practice",
      title: "Practica ahora",
      body: "Comprueba lo aprendido con un ejercicio rápido.",
      exerciseId: "ex-l1-4-fiber-net-carbs",
    },
  ];
  await db.exec(`
    insert into public.lessons
      (id, level_id, order_index, title, summary, steps, updated_at)
    values (
      'l1-lesson-4', 'nivel-1', 4,
      'Fibra y carbohidratos netos: qué cuenta realmente',
      'La fibra no cuenta como ración. Aprende a restarla si la etiqueta la muestra por separado (según FEN y ADA).',
      ${sqlText(JSON.stringify(steps))}::jsonb,
      '2026-07-13T08:00:00Z'
    );
    insert into public.lessons
      (id, level_id, order_index, title, summary, steps, updated_at)
    values (
      'l1-lesson-1', 'nivel-1', 1, 'Otra lección', 'Sin cambios',
      '[{"id":"l1-lesson-1-s1","body":"45 g de pan","foodId":"pan-molde"}]'::jsonb,
      '2026-07-13T08:00:00Z'
    );
    insert into public.level_exams
      (level_id, title, description, exercise_ids, pool_exercise_ids, questions_per_exam, updated_at)
    values (
      'nivel-1', 'Examen — Nivel 1', 'Banco de 15',
      ${sqlText(JSON.stringify(productionPool))}::jsonb,
      ${sqlText(JSON.stringify(productionPool))}::jsonb,
      5,
      '2026-07-13T08:00:00Z'
    );
    insert into public.level_exams
      (level_id, title, description, exercise_ids, pool_exercise_ids, questions_per_exam, updated_at)
    values (
      'nivel-2', 'Examen — Nivel 2', 'Otro nivel',
      '["n2-ex5"]'::jsonb,
      '["n2-ex5"]'::jsonb,
      4,
      '2026-07-13T08:00:00Z'
    );
    insert into public.foods (id, carbs) values ('pan-integral-100g', 45);
    insert into public.user_learning_state (user_id, progress, attempts)
    values (
      '11111111-1111-4111-8111-111111111111',
      '{"completedLevels":["nivel-1"]}'::jsonb,
      '[{"exerciseId":"ex-l1-4-fiber-net-carbs","selectedAnswer":"3.7"},{"exerciseId":"n1-ex10","selectedAnswer":"4.5"}]'::jsonb
    );
  `);
}

async function snapshot(db) {
  const lesson = await db.query(
    "select title, summary, steps::text as steps from public.lessons where id = 'l1-lesson-4'",
  );
  const other = await db.query(
    "select steps::text as steps from public.lessons where id = 'l1-lesson-1'",
  );
  const exams = await db.query(
    "select level_id, questions_per_exam, pool_exercise_ids, exercise_ids from public.level_exams order by level_id",
  );
  const preserved = await db.query(`
    select
      (select carbs::text from public.foods where id = 'pan-integral-100g') as carbs,
      (select attempts::text from public.user_learning_state) as attempts,
      (select progress::text from public.user_learning_state) as progress
  `);
  return { lesson: lesson.rows[0], other: other.rows[0], exams: exams.rows, preserved: preserved.rows[0] };
}

async function main() {
  const migrationSql = fs.readFileSync(migrationFile, "utf8");
  const db = new PGlite();
  await schema(db);
  await loadFixture(db);
  await db.exec(migrationSql);
  const once = await snapshot(db);
  await db.exec(migrationSql);
  const twice = await snapshot(db);

  const steps = JSON.parse(once.lesson.steps);
  const byId = new Map(steps.map((step) => [step.id, step]));
  if (once.lesson.title !== "Fibra en el etiquetado europeo") {
    throw new Error(`lesson title: ${once.lesson.title}`);
  }
  if (byId.get("l1-lesson-4-s1").body !== "Es un tipo de carbohidrato que tu cuerpo no digiere. No sube la glucosa. La FEN recomienda 25-30 g de fibra al día.") {
    throw new Error("step s1 was rewritten");
  }
  if (!byId.get("l1-lesson-4-s1").sourceIds.includes("fen")) {
    throw new Error("step s1 lost its source");
  }
  if (byId.get("l1-lesson-4-s3").foodId) {
    throw new Error("hypothetical example still points at a food card");
  }
  if (!byId.get("l1-lesson-4-s3").body.includes("cuentas 40 g de hidratos declarados")) {
    throw new Error("step s3 does not count declared grams");
  }
  if (byId.get("l1-lesson-4-s3").body.includes("raciones")) {
    throw new Error("step s3 still states a ration count");
  }
  if (!byId.get("l1-lesson-4-s4").sourceIds.includes("migajas-fiber-policy")) {
    throw new Error("step s4 lost its source");
  }
  if (byId.get("l1-lesson-4-practice").exerciseId !== "ex-l1-4-eu-label-carbs") {
    throw new Error("practice still points at the retired question");
  }
  if (once.other.steps !== '[{"id": "l1-lesson-1-s1", "body": "45 g de pan", "foodId": "pan-molde"}]') {
    throw new Error(`unrelated lesson changed: ${once.other.steps}`);
  }

  const nivel1 = once.exams.find((row) => row.level_id === "nivel-1");
  const ids = nivel1.pool_exercise_ids;
  if (ids.length !== 15 || nivel1.questions_per_exam !== 5) {
    throw new Error(`pool size changed: ${ids.length} / ${nivel1.questions_per_exam}`);
  }
  if (JSON.stringify(ids) !== JSON.stringify(nivel1.exercise_ids)) {
    throw new Error("pool and exercise list diverged");
  }
  if (ids.includes("ex-l1-4-fiber-net-carbs") || ids.includes("n1-ex10")) {
    throw new Error(`old ids remain: ${ids.join(",")}`);
  }
  if (ids[3] !== "ex-l1-4-eu-label-carbs" || ids[9] !== "n1-ex10-eu-label") {
    throw new Error(`replacement ids are out of order: ${ids.join(",")}`);
  }
  const nivel2 = once.exams.find((row) => row.level_id === "nivel-2");
  if (JSON.stringify(nivel2.pool_exercise_ids) !== '["n2-ex5"]') {
    throw new Error("nivel-2 pool changed");
  }
  if (
    once.preserved.carbs !== "45" ||
    !once.preserved.attempts.includes("ex-l1-4-fiber-net-carbs") ||
    !once.preserved.attempts.includes("4.5") ||
    !once.preserved.progress.includes("nivel-1")
  ) {
    throw new Error(`history or catalog changed: ${JSON.stringify(once.preserved)}`);
  }
  if (JSON.stringify(once) !== JSON.stringify(twice)) {
    throw new Error("running the migration twice changed the result");
  }

  const empty = new PGlite();
  await schema(empty);
  await empty.exec(migrationSql);
  const emptyCount = await empty.query("select count(*)::int as n from public.lessons");
  if (emptyCount.rows[0].n !== 0) {
    throw new Error("empty database gained rows");
  }

  console.log(JSON.stringify({ passed: true, pool: ids.length }));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
