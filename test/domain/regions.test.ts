import { describe, it, expect } from "vitest";
import {
  REGIONS,
  DEFAULT_REGION_ID,
  getRegionById,
  formatExchangeRule,
  regionIdFromQuery,
  recommendCourseUrl,
  resolveActiveRegionAvailability,
  resolveActiveRegionId,
  resolveOnboardingRegionId,
  resolveRegionIdFromOnboarding,
} from "@/lib/domain/regions";

describe("getRegionById", () => {
  it("returns Spain by default", () => {
    expect(getRegionById(null).id).toBe(DEFAULT_REGION_ID);
    expect(getRegionById("do").exchangeUnitG).toBe(15);
  });
});

describe("formatExchangeRule", () => {
  it("describes the exchange unit per region", () => {
    expect(formatExchangeRule(getRegionById("es"))).toBe(
      "10 g de carbohidratos = 1 ración",
    );
    expect(formatExchangeRule(getRegionById("do"))).toBe(
      "15 g de carbohidratos = 1 ración",
    );
  });
});

describe("resolveRegionIdFromOnboarding", () => {
  it("prefers regionId when present", () => {
    expect(resolveRegionIdFromOnboarding({ regionId: "do" })).toBe("do");
  });

  it("maps legacy country label", () => {
    expect(
      resolveRegionIdFromOnboarding({ country: "República Dominicana" }),
    ).toBe("do");
  });

  it("falls back to Spain", () => {
    expect(resolveRegionIdFromOnboarding(null)).toBe("es");
  });
});

describe("resolveActiveRegionId", () => {
  it("lets a signed-in account win over a contradictory cookie", () => {
    expect(
      resolveActiveRegionId({
        accountRegionId: "do",
        onboarding: { regionId: "es", country: "España" },
      }),
    ).toBe("do");
    expect(
      resolveActiveRegionId({
        accountRegionId: "es",
        onboarding: { regionId: "do" },
      }),
    ).toBe("es");
  });

  it("uses the cookie for an anonymous visitor", () => {
    expect(
      resolveActiveRegionId({
        accountRegionId: null,
        onboarding: { regionId: "do" },
      }),
    ).toBe("do");
    expect(
      resolveActiveRegionId({
        onboarding: { country: "República Dominicana" },
      }),
    ).toBe("do");
  });

  it("uses the cookie when a session has no profile yet", () => {
    expect(
      resolveActiveRegionId({
        accountRegionId: null,
        onboarding: { regionId: "do" },
      }),
    ).toBe("do");
  });

  it("does not use the cookie when an authenticated profile read fails", () => {
    const failed = resolveActiveRegionAvailability({
      authenticated: true,
      profileRead: "error",
      onboarding: { regionId: "es" },
    });
    expect(failed.available).toBe(false);

    const missing = resolveActiveRegionAvailability({
      authenticated: true,
      profileRead: "missing",
      onboarding: { regionId: "do" },
    });
    expect(missing).toEqual({ available: true, regionId: "do" });

    const present = resolveActiveRegionAvailability({
      authenticated: true,
      profileRead: "ok",
      accountRegionId: "do",
      onboarding: { regionId: "es" },
    });
    expect(present).toEqual({ available: true, regionId: "do" });
  });

  it("defaults to Spain when neither source names a region", () => {
    expect(resolveActiveRegionId({ accountRegionId: null, onboarding: null })).toBe(
      "es",
    );
    expect(resolveActiveRegionId({ accountRegionId: "fr" })).toBe("es");
  });
});

describe("resolveOnboardingRegionId", () => {
  it("preselects a valid recommendation before onboarding is done", () => {
    expect(
      resolveOnboardingRegionId({
        queryRegion: "do",
        state: { regionId: "es" },
      }),
    ).toBe("do");
  });

  it("ignores an unknown recommendation", () => {
    expect(regionIdFromQuery("fr")).toBeNull();
    expect(regionIdFromQuery(" DO ")).toBe("do");
    expect(resolveOnboardingRegionId({ queryRegion: "fr" })).toBe("es");
  });

  it("keeps the account country over the link", () => {
    expect(
      resolveOnboardingRegionId({
        accountRegionId: "es",
        queryRegion: "do",
      }),
    ).toBe("es");
  });

  it("keeps the saved country once onboarding is complete", () => {
    expect(
      resolveOnboardingRegionId({
        queryRegion: "do",
        onboardingCompleted: true,
        state: { regionId: "es" },
      }),
    ).toBe("es");
  });
});

describe("recommendCourseUrl", () => {
  it("builds an onboarding link with the account country", () => {
    expect(
      recommendCourseUrl("https://migajas.vercel.app/", "do"),
    ).toBe("https://migajas.vercel.app/onboarding?region=do");
  });

  it("falls back to Spain when the country is unknown", () => {
    expect(recommendCourseUrl("https://migajas.vercel.app", "fr")).toBe(
      "https://migajas.vercel.app/onboarding?region=es",
    );
  });
});

describe("REGIONS", () => {
  it("includes Spain and Dominican Republic", () => {
    expect(REGIONS.map((region) => region.id)).toEqual(["es", "do"]);
  });
});
