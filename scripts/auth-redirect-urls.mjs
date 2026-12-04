export const CANONICAL_SITE_URL = "https://migajas.org";
export const LEGACY_SITE_URL = "https://migajas.vercel.app";
export const LOCAL_SITE_URL = "http://localhost:3000";

export const REQUIRED_AUTH_REDIRECTS = [
  `${CANONICAL_SITE_URL}/**`,
  `${LEGACY_SITE_URL}/**`,
  `${LOCAL_SITE_URL}/**`,
];

export function parseAuthAllowList(value) {
  if (!value) return [];
  return value
    .split(/[,\n]/)
    .map((entry) => entry.trim())
    .filter(Boolean);
}

/** Keep every current entry, then append required URLs that are absent. */
export function mergeAuthAllowList(
  current,
  required = REQUIRED_AUTH_REDIRECTS,
) {
  const merged = parseAuthAllowList(current);
  const seen = new Set(merged);
  for (const entry of required) {
    if (seen.has(entry)) continue;
    merged.push(entry);
    seen.add(entry);
  }
  return merged.join(",");
}

/** Patch body for Auth. Password policy and other fields stay untouched. */
export function buildAuthUrlPatch(currentAllowList) {
  return {
    site_url: CANONICAL_SITE_URL,
    uri_allow_list: mergeAuthAllowList(currentAllowList),
  };
}
