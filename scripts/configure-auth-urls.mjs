import fs from "node:fs";
import path from "node:path";
import {
  CANONICAL_SITE_URL,
  LEGACY_SITE_URL,
  LOCAL_SITE_URL,
  REQUIRED_AUTH_REDIRECTS,
  buildAuthUrlPatch,
} from "./auth-redirect-urls.mjs";

const PROJECT_REF = "tqxxdajuguthwljzmqfe";

function loadDotEnv(filePath) {
  if (!fs.existsSync(filePath)) return;
  for (const line of fs.readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const index = trimmed.indexOf("=");
    if (index === -1) continue;
    const key = trimmed.slice(0, index).trim();
    const value = trimmed.slice(index + 1).trim();
    if (key && value && !process.env[key]) process.env[key] = value;
  }
}

async function readAuthConfig(accessToken) {
  const response = await fetch(
    `https://api.supabase.com/v1/projects/${PROJECT_REF}/config/auth`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  );
  const body = await response.text();
  if (!response.ok) {
    throw new Error(`No se pudo leer Auth (${response.status}).`);
  }
  return JSON.parse(body);
}

async function patchAuth(accessToken, payload) {
  return fetch(
    `https://api.supabase.com/v1/projects/${PROJECT_REF}/config/auth`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    },
  );
}

function printUrlPlan() {
  console.log(`- Site URL: ${CANONICAL_SITE_URL}`);
  console.log("- Allow list que debe seguir presente:");
  for (const entry of REQUIRED_AUTH_REDIRECTS) {
    console.log(`  ${entry}`);
  }
  console.log(
    "- Cualquier otra entrada ya configurada se conserva. El parche no incluye política de contraseñas.",
  );
}

async function main() {
  loadDotEnv(path.join(process.cwd(), ".env.supabase"));
  loadDotEnv(path.join(process.cwd(), ".env.local"));

  const apply = process.argv.includes("--apply");
  if (!apply) {
    console.log("Dry run. No se llama a Supabase y no se modifica Auth.");
    printUrlPlan();
    console.log(
      `Referencia local que también se conserva: ${LOCAL_SITE_URL}/** y el alias ${LEGACY_SITE_URL}/**.`,
    );
    console.log(
      "Para escribir en el proyecto en vivo, después de revisar el checklist: node scripts/configure-auth-urls.mjs --apply",
    );
    return;
  }

  const accessToken = process.env.SUPABASE_ACCESS_TOKEN;
  if (!accessToken) {
    console.error(
      "Falta SUPABASE_ACCESS_TOKEN. Créalo en https://supabase.com/dashboard/account/tokens",
    );
    console.error("Guárdalo en .env.local o .env.supabase (no lo subas a git).");
    process.exit(1);
  }

  const current = await readAuthConfig(accessToken);
  const payload = buildAuthUrlPatch(current.uri_allow_list);
  const response = await patchAuth(accessToken, payload);
  const body = await response.text();

  if (!response.ok) {
    console.error("Error configurando Auth:", response.status, body);
    process.exit(1);
  }

  console.log("Auth: solo se actualizan las URLs.");
  console.log(`- Site URL: ${payload.site_url}`);
  console.log(`- Redirect URLs: ${payload.uri_allow_list}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
