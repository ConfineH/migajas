import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import {
  CANONICAL_SITE_URL,
  isLegacyRedirectExemptPath,
  isSupabaseAuthCookie,
  legacyProductionRedirectUrl,
  resolvePublicSiteUrl,
} from "@/lib/domain/canonical-host";
import { proxy } from "@/proxy";

describe("resolvePublicSiteUrl", () => {
  it("uses the canonical origin when unset", () => {
    expect(resolvePublicSiteUrl(undefined)).toBe(CANONICAL_SITE_URL);
    expect(resolvePublicSiteUrl("")).toBe(CANONICAL_SITE_URL);
    expect(resolvePublicSiteUrl("  ")).toBe(CANONICAL_SITE_URL);
  });

  it("rewrites the legacy production host", () => {
    expect(resolvePublicSiteUrl("https://migajas.vercel.app")).toBe(
      CANONICAL_SITE_URL,
    );
    expect(resolvePublicSiteUrl("https://migajas.vercel.app/")).toBe(
      CANONICAL_SITE_URL,
    );
  });

  it("keeps local and other origins", () => {
    expect(resolvePublicSiteUrl("http://localhost:3000/")).toBe(
      "http://localhost:3000",
    );
    expect(resolvePublicSiteUrl("https://migajas.org")).toBe(
      "https://migajas.org",
    );
  });
});

describe("legacyProductionRedirectUrl", () => {
  it("preserves path and query from the legacy host", () => {
    expect(
      legacyProductionRedirectUrl({
        host: "migajas.vercel.app",
        pathname: "/learn/nivel-1",
        search: "?from=home&next=%2Flearn%3Fregion%3Des",
        cookieNames: [],
      }),
    ).toBe(
      "https://migajas.org/learn/nivel-1?from=home&next=%2Flearn%3Fregion%3Des",
    );
  });

  it("preserves the root path", () => {
    expect(
      legacyProductionRedirectUrl({
        host: "migajas.vercel.app",
        pathname: "/",
        search: "",
        cookieNames: [],
      }),
    ).toBe("https://migajas.org/");
  });

  it("reads the host from x-forwarded-host when host is absent", () => {
    expect(
      legacyProductionRedirectUrl({
        host: null,
        forwardedHost: "migajas.vercel.app, migajas.vercel.app",
        pathname: "/onboarding",
        search: "?region=es",
        cookieNames: [],
      }),
    ).toBe("https://migajas.org/onboarding?region=es");
  });

  it("does not redirect the canonical host, www, or preview hosts", () => {
    for (const host of [
      "migajas.org",
      "www.migajas.org",
      "migajas-git-main-joseahyeon-gmailcoms-projects.vercel.app",
      "localhost:3000",
    ]) {
      expect(
        legacyProductionRedirectUrl({
          host,
          pathname: "/learn",
          search: "?x=1",
          cookieNames: [],
        }),
      ).toBeNull();
    }
  });

  it("prefers the host header over a spoofed forwarded host", () => {
    expect(
      legacyProductionRedirectUrl({
        host: "migajas.org",
        forwardedHost: "migajas.vercel.app",
        pathname: "/",
        search: "",
        cookieNames: [],
      }),
    ).toBeNull();
  });

  it("keeps cron and the auth callback on the host that received them", () => {
    expect(isLegacyRedirectExemptPath("/api/cron/purge-intake")).toBe(true);
    expect(isLegacyRedirectExemptPath("/auth/callback")).toBe(true);
    expect(
      legacyProductionRedirectUrl({
        host: "migajas.vercel.app",
        pathname: "/api/cron/purge-intake",
        search: "",
        cookieNames: [],
      }),
    ).toBeNull();
    expect(
      legacyProductionRedirectUrl({
        host: "migajas.vercel.app",
        pathname: "/auth/callback",
        search: "?code=abc&next=%2Finicio",
        cookieNames: [],
      }),
    ).toBeNull();
  });

  it("does not redirect a browser that still has a Supabase auth cookie", () => {
    expect(isSupabaseAuthCookie("sb-tqxxdajuguthwljzmqfe-auth-token.0")).toBe(
      true,
    );
    expect(
      isSupabaseAuthCookie("sb-tqxxdajuguthwljzmqfe-auth-token-code-verifier"),
    ).toBe(true);
    expect(isSupabaseAuthCookie("migajas_progress")).toBe(false);

    expect(
      legacyProductionRedirectUrl({
        host: "migajas.vercel.app",
        pathname: "/inicio",
        search: "",
        cookieNames: ["migajas_progress", "sb-project-auth-token"],
      }),
    ).toBeNull();
  });
});

describe("proxy legacy host redirect", () => {
  it("returns a permanent redirect that preserves the query", async () => {
    const request = new NextRequest(
      "https://migajas.vercel.app/profesionales?utm=kit",
      { headers: { host: "migajas.vercel.app" } },
    );

    const response = await proxy(request);

    expect(response.status).toBe(308);
    expect(response.headers.get("location")).toBe(
      "https://migajas.org/profesionales?utm=kit",
    );
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(response.headers.get("vary")).toBe("Cookie");
  });

  it("continues on the canonical host", async () => {
    const request = new NextRequest("https://migajas.org/learn", {
      headers: { host: "migajas.org" },
    });

    const response = await proxy(request);

    expect(response.status).not.toBe(308);
    expect(response.headers.get("location")).toBeNull();
  });
});
