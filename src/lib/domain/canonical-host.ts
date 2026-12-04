export const CANONICAL_SITE_URL = "https://migajas.org";
export const LEGACY_PRODUCTION_HOST = "migajas.vercel.app";

const SUPABASE_AUTH_COOKIE_PREFIX = "sb-";
const SUPABASE_AUTH_COOKIE_MARKER = "auth-token";

export function hostnameFromHeader(
  value: string | null | undefined,
): string | null {
  if (!value) return null;
  const first = value.split(",")[0]?.trim();
  if (!first) return null;
  try {
    return new URL(`http://${first}`).hostname.toLowerCase();
  } catch {
    return null;
  }
}

/**
 * Public origin for metadata, sitemap, and auth links built on the server.
 * An empty value uses the canonical site. The old production host is rewritten
 * so a stale NEXT_PUBLIC_SITE_URL cannot keep emitting migajas.vercel.app.
 */
export function resolvePublicSiteUrl(
  configured: string | null | undefined,
): string {
  const trimmed = configured?.trim().replace(/\/$/, "") ?? "";
  if (!trimmed) return CANONICAL_SITE_URL;
  try {
    const url = new URL(trimmed);
    if (url.hostname.toLowerCase() === LEGACY_PRODUCTION_HOST) {
      return CANONICAL_SITE_URL;
    }
  } catch {
    return trimmed;
  }
  return trimmed;
}

export function isSupabaseAuthCookie(name: string): boolean {
  return (
    name.startsWith(SUPABASE_AUTH_COOKIE_PREFIX) &&
    name.includes(SUPABASE_AUTH_COOKIE_MARKER)
  );
}

/** Paths that must stay on the host that received them. */
export function isLegacyRedirectExemptPath(pathname: string): boolean {
  return (
    pathname === "/api/cron" ||
    pathname.startsWith("/api/cron/") ||
    pathname === "/auth/callback"
  );
}

export interface LegacyHostRedirectInput {
  host: string | null;
  forwardedHost?: string | null;
  pathname: string;
  search: string;
  cookieNames: readonly string[];
}

/**
 * Permanent move from the public Vercel alias to https://migajas.org.
 * Returns null when the redirect would drop a host-scoped Supabase session
 * or interrupt cron / PKCE callback handling.
 */
export function legacyProductionRedirectUrl(
  input: LegacyHostRedirectInput,
): string | null {
  const hostname =
    hostnameFromHeader(input.host) ??
    hostnameFromHeader(input.forwardedHost);
  if (hostname !== LEGACY_PRODUCTION_HOST) return null;
  if (!input.pathname.startsWith("/") || input.pathname.startsWith("//")) {
    return null;
  }
  if (isLegacyRedirectExemptPath(input.pathname)) return null;
  if (input.cookieNames.some(isSupabaseAuthCookie)) return null;

  const destination = new URL(CANONICAL_SITE_URL);
  destination.pathname = input.pathname;
  const search = input.search
    ? input.search.startsWith("?")
      ? input.search
      : `?${input.search}`
    : "";
  return `${destination.origin}${destination.pathname}${search}`;
}
