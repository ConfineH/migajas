import { describe, expect, it } from "vitest";
import {
  buildAuthUrlPatch,
  mergeAuthAllowList,
} from "../../scripts/auth-redirect-urls.mjs";

describe("buildAuthUrlPatch", () => {
  it("adds the canonical redirect and keeps legitimate entries", () => {
    const current = [
      "https://migajas.vercel.app/**",
      "http://localhost:3000/**",
      "https://staging.example.test/**",
    ].join(",");

    const patch = buildAuthUrlPatch(current);

    expect(Object.keys(patch).sort()).toEqual(["site_url", "uri_allow_list"]);
    expect(patch.site_url).toBe("https://migajas.org");
    expect(patch.uri_allow_list.split(",")).toEqual([
      "https://migajas.vercel.app/**",
      "http://localhost:3000/**",
      "https://staging.example.test/**",
      "https://migajas.org/**",
    ]);
  });

  it("does not duplicate URLs that are already allowed", () => {
    const current =
      "https://migajas.org/**\nhttps://migajas.vercel.app/**, http://localhost:3000/**";

    expect(mergeAuthAllowList(current).split(",")).toEqual([
      "https://migajas.org/**",
      "https://migajas.vercel.app/**",
      "http://localhost:3000/**",
    ]);
  });
});
