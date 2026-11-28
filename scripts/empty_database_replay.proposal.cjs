const fs = require("fs");
const path = require("path");
const { PGlite } = require("@electric-sql/pglite");

// Local-only probe. It does not connect to Supabase and it does not edit
// the historical migration files. Production must not run this script.
const repoRoot = path.resolve(__dirname, "..");
const migrationsDir = path.join(repoRoot, "supabase/migrations");
const SEED = "20260713160000_seed_content.sql";
const LOCK = "20260714160300_lock_admin_rpc.sql";

const PREAMBLE = `
alter table public.level_exams
  add column if not exists pool_exercise_ids jsonb,
  add column if not exists questions_per_exam integer;
`;

function files() {
  return fs
    .readdirSync(migrationsDir)
    .filter((name) => name.endsWith(".sql"))
    .sort();
}

function transform(name, sql) {
  if (name !== LOCK) return sql;
  return `
    do $replay_guard$
    begin
      if to_regprocedure('public.get_org_dashboard_stats()') is null then
        raise notice 'replay shim: get_org_dashboard_stats does not exist yet';
      else
        execute 'revoke all on function public.get_org_dashboard_stats() from public';
        execute 'revoke all on function public.get_org_dashboard_stats() from anon';
        execute 'revoke all on function public.get_org_dashboard_stats() from authenticated';
        execute 'grant execute on function public.get_org_dashboard_stats() to service_role';
      end if;
    end
    $replay_guard$;
  `;
}

async function prepare(db) {
  await db.exec(`
    create role anon nologin;
    create role authenticated nologin;
    create role service_role nologin bypassrls;
    create schema if not exists auth;
    create table if not exists auth.users (
      id uuid primary key,
      email text,
      raw_user_meta_data jsonb not null default '{}'::jsonb
    );
    create or replace function auth.uid()
    returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
    $$;
    create or replace function auth.role()
    returns text language sql stable as $$
      select coalesce(
        nullif(current_setting('request.jwt.claim.role', true), ''),
        (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role')
      );
    $$;
  `);
}

async function replay({ shim }) {
  const db = new PGlite();
  await prepare(db);
  const applied = [];
  const failures = [];
  for (const name of files()) {
    if (shim && name === SEED) {
      await db.exec(PREAMBLE);
    }
    const raw = fs.readFileSync(path.join(migrationsDir, name), "utf8");
    const sql = shim ? transform(name, raw) : raw;
    try {
      await db.exec(sql);
      applied.push(name);
    } catch (error) {
      failures.push({
        file: name,
        message: String(error.message || error).split("\n")[0],
      });
      if (!shim) break;
    }
  }
  let grants = null;
  if (shim && failures.length === 0) {
    const result = await db.query(`
      select
        has_function_privilege('authenticated', 'public.get_org_dashboard_stats()', 'execute') as authenticated_execute,
        has_function_privilege('service_role', 'public.get_org_dashboard_stats()', 'execute') as service_execute
    `);
    grants = result.rows[0];
  }
  return { applied: applied.length, failures, grants };
}

async function main() {
  const plain = await replay({ shim: false });
  const first = plain.failures[0];
  if (!first || first.file !== SEED || !/pool_exercise_ids/.test(first.message)) {
    throw new Error(`expected the seed to fail on pool_exercise_ids, got ${JSON.stringify(first)}`);
  }

  const db = new PGlite();
  await prepare(db);
  const names = files();
  const seedAt = names.indexOf(SEED);
  for (const name of names.slice(0, seedAt)) {
    await db.exec(fs.readFileSync(path.join(migrationsDir, name), "utf8"));
  }
  await db.exec(PREAMBLE);
  await db.exec(fs.readFileSync(path.join(migrationsDir, SEED), "utf8"));
  const between = names.slice(seedAt + 1, names.indexOf(LOCK));
  for (const name of between) {
    await db.exec(fs.readFileSync(path.join(migrationsDir, name), "utf8"));
  }
  let lockMessage = "";
  try {
    await db.exec(fs.readFileSync(path.join(migrationsDir, LOCK), "utf8"));
  } catch (error) {
    lockMessage = String(error.message || error).split("\n")[0];
  }
  if (!/get_org_dashboard_stats/.test(lockMessage)) {
    throw new Error(`expected the lock file to fail on the missing function, got ${lockMessage}`);
  }

  const shimmed = await replay({ shim: true });
  const report = {
    plainStopsAt: first,
    lockAfterSeed: lockMessage,
    shimmedFailures: shimmed.failures,
    shimmedApplied: shimmed.applied,
    grantsAfterShim: shimmed.grants,
  };
  if (
    !shimmed.grants ||
    shimmed.grants.authenticated_execute !== false ||
    shimmed.grants.service_execute !== true
  ) {
    throw new Error(`unexpected final grants ${JSON.stringify(shimmed.grants)}`);
  }
  console.log(JSON.stringify(report, null, 2));
  if (shimmed.failures.some((failure) => failure.file === SEED || failure.file === LOCK)) {
    throw new Error("shim did not get past the two PR #3 files");
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
