const fs = require("fs");
const path = require("path");
const { PGlite } = require("@electric-sql/pglite");

const migrationFile = path.join(
  __dirname,
  "../supabase/migrations/20261128120000_withhold_disputed_exam_questions.sql",
);
const withheld = ["n2-ex4", "n3-ex6", "n3-ex11", "n4-ex5", "n4-ex6"];

function sqlText(value) {
  return `'${String(value).replaceAll("'", "''")}'`;
}

async function main() {
  const sql = fs.readFileSync(migrationFile, "utf8");
  if (/intake_entries|user_profiles|user_learning_state|carbs_g/i.test(sql)) {
    throw new Error("migration touches clinical or learning rows");
  }

  const db = new PGlite();
  await db.exec(`
    create table public.level_exams (
      level_id text primary key,
      title text,
      description text,
      exercise_ids jsonb not null,
      pool_exercise_ids jsonb not null,
      questions_per_exam integer not null,
      updated_at timestamptz
    );
    create table public.foods (
      id text primary key,
      carbs_g numeric not null
    );
    create table public.user_learning_state (
      user_id uuid primary key,
      progress jsonb,
      attempts jsonb
    );
  `);

  const pools = {
    "nivel-2": ["ex-l2-1-rice-pasta-portions", "n2-ex4", "n2-ex5", "n2-ex8", "n2-ex10"],
    "nivel-3": ["ex-l3-1-vegetable-carb-identify", "n3-ex4", "n3-ex6", "n3-ex7", "n3-ex8", "n3-ex11"],
    "nivel-4": ["ex-l4-1-mixed-plate-sum", "n4-ex4", "n4-ex5", "n4-ex6", "n4-ex7", "n4-ex8"],
  };
  for (const [levelId, ids] of Object.entries(pools)) {
    const json = sqlText(JSON.stringify(ids));
    await db.exec(`
      insert into public.level_exams
        (level_id, exercise_ids, pool_exercise_ids, questions_per_exam)
      values (${sqlText(levelId)}, ${json}::jsonb, ${json}::jsonb, 4);
    `);
  }
  await db.exec(`
    create role anon nologin;
    create role authenticated nologin;
    create role service_role nologin bypassrls;
    insert into public.foods (id, carbs_g) values ('es-patata-asada', 69), ('pan-blanco', 10);
    insert into public.user_learning_state (user_id, progress, attempts)
    values (
      '11111111-1111-4111-8111-111111111111',
      '{"activeExamSessions":[{"levelId":"nivel-2","exerciseIds":["n2-ex4","n2-ex5","n2-ex8","n2-ex10"],"inProgress":true}]}'::jsonb,
      '[{"exerciseId":"n2-ex4","isCorrect":true}]'::jsonb
    );
  `);

  await db.exec(sql);

  const exams = await db.query(
    "select level_id, pool_exercise_ids, exercise_ids from public.level_exams order by level_id",
  );
  for (const row of exams.rows) {
    const pool = row.pool_exercise_ids;
    for (const id of withheld) {
      if (pool.includes(id)) throw new Error(`${row.level_id} still draws ${id}`);
    }
    if (JSON.stringify(pool) !== JSON.stringify(row.exercise_ids)) {
      throw new Error(`${row.level_id} pool and exercise list diverged`);
    }
    if (pool.length < 4) throw new Error(`${row.level_id} pool is too small`);
  }
  if (!exams.rows.find((row) => row.level_id === "nivel-2").pool_exercise_ids.includes("n2-ex5")) {
    throw new Error("a kept question was removed");
  }

  const preserved = await db.query(`
    select
      (select carbs_g::text from public.foods where id = 'es-patata-asada') as carbs,
      (select attempts::text from public.user_learning_state) as attempts,
      (select progress::text from public.user_learning_state) as progress
  `);
  const row = preserved.rows[0];
  if (row.carbs !== "69" || !row.attempts.includes("n2-ex4") || !row.progress.includes("n2-ex4")) {
    throw new Error(`history or catalog row changed: ${JSON.stringify(row)}`);
  }

  await db.exec(`
    alter table public.foods enable row level security;
    grant select on public.foods to anon, authenticated, service_role;
  `);
  await db.exec("set role authenticated");
  const asLearner = await db.query("select id from public.foods order by id");
  const learnerIds = asLearner.rows.map((item) => item.id);
  if (learnerIds.includes("es-patata-asada") || !learnerIds.includes("pan-blanco")) {
    throw new Error(`public read still offers the withheld food: ${learnerIds.join(",")}`);
  }
  await db.exec("reset role");
  await db.exec("set role service_role");
  const asReview = await db.query(
    "select carbs_g::text as carbs from public.foods where id = 'es-patata-asada'",
  );
  if (asReview.rows[0]?.carbs !== "69") {
    throw new Error("review role cannot read the stored potato row");
  }

  console.log(JSON.stringify({ passed: true, levels: exams.rows.length, publicIds: learnerIds }));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
