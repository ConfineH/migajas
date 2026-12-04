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

const REDIRECT_METHODS = new Set(["GET", "HEAD"]);

export interface LegacyHostRedirectInput {
  method?: string;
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
  const method = (input.method ?? "GET").toUpperCase();
  if (!REDIRECT_METHODS.has(method)) return null;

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

/**
 * Origin that must receive the PKCE callback. The verifier cookie is stored
 * on the host that handled the request, so a reset started on the legacy
 * alias has to come back to that alias. Other hosts use the public site URL.
 */
export function authCallbackOrigin(input: {
  requestHost: string | null;
  forwardedHost?: string | null;
  configuredSiteUrl?: string | null;
}): string {
  const hostname =
    hostnameFromHeader(input.requestHost) ??
    hostnameFromHeader(input.forwardedHost);
  if (hostname === LEGACY_PRODUCTION_HOST) {
    return `https://${LEGACY_PRODUCTION_HOST}`;
  }
  if (hostname === "migajas.org" || hostname === "www.migajas.org") {
    return CANONICAL_SITE_URL;
  }
  const rawHost = input.requestHost?.split(",")[0]?.trim();
  if ((hostname === "localhost" || hostname === "127.0.0.1") && rawHost) {
    return `http://${rawHost}`;
  }
  return resolvePublicSiteUrl(input.configuredSiteUrl);
}
