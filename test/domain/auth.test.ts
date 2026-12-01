import { describe, it, expect } from "vitest";
import {
  resolveAuthMode,
  sanitizePostAuthRedirect,
  buildOAuthCallbackUrl,
  getAuthSiteOrigin,
  resolveAuthCallbackRedirect,
  formatUserDisplayName,
  type AuthUserSummary,
} from "@/lib/domain/auth";

describe("resolveAuthMode", () => {
  it("returns guest when user id is missing", () => {
    expect(resolveAuthMode(null)).toBe("guest");
    expect(resolveAuthMode(undefined)).toBe("guest");
    expect(resolveAuthMode("")).toBe("guest");
  });

  it("returns authenticated when user id is present", () => {
    expect(resolveAuthMode("user-123")).toBe("authenticated");
  });
});

describe("sanitizePostAuthRedirect", () => {
  it.each([
    "/\\evil.example",
    "/%5cevil.example",
    "/%2fevil.example",
    "/\t/evil.example",
    "/\n/evil.example",
    "/%0d%0aLocation:evil.example",
    "/%invalid",
  ])("rejects unsafe or malformed redirect %j", (next) => {
    expect(sanitizePostAuthRedirect(next)).toBe("/inicio");
    expect(buildOAuthCallbackUrl("https://migajas.org", next)).toBe(
      "https://migajas.org/auth/callback",
    );
    expect(resolveAuthCallbackRedirect(next, null)).toBe("/inicio");
  });

  it("preserves internal paths with query and fragment", () => {
    const next = "/learn/nivel-1?from=login#lecciones";
    expect(sanitizePostAuthRedirect(next)).toBe(next);
  });

  it("allows internal relative paths", () => {
    expect(sanitizePostAuthRedirect("/learn")).toBe("/learn");
    expect(sanitizePostAuthRedirect("/onboarding")).toBe("/onboarding");
  });

  it("blocks external URLs", () => {
    expect(sanitizePostAuthRedirect("https://evil.com")).toBe("/inicio");
    expect(sanitizePostAuthRedirect("//evil.com")).toBe("/inicio");
  });

  it("falls back when next is empty", () => {
    expect(sanitizePostAuthRedirect(null)).toBe("/inicio");
    expect(sanitizePostAuthRedirect(undefined)).toBe("/inicio");
    expect(sanitizePostAuthRedirect("")).toBe("/inicio");
  });

  it("uses custom fallback when provided", () => {
    expect(sanitizePostAuthRedirect(null, "/onboarding")).toBe("/onboarding");
  });
});

describe("buildOAuthCallbackUrl", () => {
  it("builds callback URL with encoded next path", () => {
    expect(buildOAuthCallbackUrl("https://migajas.app", "/onboarding")).toBe(
      "https://migajas.app/auth/callback?next=%2Fonboarding",
    );
  });

  it("omits next query when path is default", () => {
    expect(buildOAuthCallbackUrl("https://migajas.app", "/inicio")).toBe(
      "https://migajas.app/auth/callback",
    );
  });
});

describe("getAuthSiteOrigin", () => {
  it("trims trailing slash from site url", () => {
    expect(getAuthSiteOrigin("https://migajas.vercel.app/")).toBe(
      "https://migajas.vercel.app",
    );
  });

  it("falls back when site url is missing", () => {
    expect(getAuthSiteOrigin(null)).toBe("http://localhost:3000");
  });
});

describe("resolveAuthCallbackRedirect", () => {
  it("prefers explicit next path", () => {
    expect(resolveAuthCallbackRedirect("/progress", "recovery")).toBe(
      "/progress",
    );
  });

  it("routes recovery flows to reset password", () => {
    expect(resolveAuthCallbackRedirect(null, "recovery")).toBe(
      "/auth/reset-password",
    );
  });

  it("routes signup confirmation to confirmed page", () => {
    expect(resolveAuthCallbackRedirect(null, "signup")).toBe("/auth/confirmed");
  });

  it("defaults to inicio", () => {
    expect(resolveAuthCallbackRedirect(null, null)).toBe("/inicio");
  });
});

describe("formatUserDisplayName", () => {
  it("prefers display name over email", () => {
    const user: AuthUserSummary = {
      id: "1",
      email: "ana@example.com",
      displayName: "Ana",
      provider: "google",
    };
    expect(formatUserDisplayName(user)).toBe("Ana");
  });

  it("falls back to email prefix", () => {
    const user: AuthUserSummary = {
      id: "1",
      email: "ana@example.com",
      displayName: null,
      provider: "google",
    };
    expect(formatUserDisplayName(user)).toBe("ana");
  });

  it("returns generic label when no identity fields", () => {
    const user: AuthUserSummary = {
      id: "1",
      email: null,
      displayName: null,
      provider: "google",
    };
    expect(formatUserDisplayName(user)).toBe("Usuario");
  });
});
