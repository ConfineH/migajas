import { NextResponse, type NextRequest } from "next/server";
import { legacyProductionRedirectUrl } from "@/lib/domain/canonical-host";
import { updateSession } from "@/lib/supabase/middleware";

export async function proxy(request: NextRequest) {
  const redirectUrl = legacyProductionRedirectUrl({
    method: request.method,
    host: request.headers.get("host"),
    forwardedHost: request.headers.get("x-forwarded-host"),
    pathname: request.nextUrl.pathname,
    search: request.nextUrl.search,
    cookieNames: request.cookies.getAll().map((cookie) => cookie.name),
  });

  if (redirectUrl) {
    const response = NextResponse.redirect(redirectUrl, 308);
    // The decision depends on the Supabase cookie. A shared cache must not
    // reuse this 308 for a browser that still holds a session on the old host.
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("Vary", "Cookie");
    return response;
  }

  return updateSession(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
