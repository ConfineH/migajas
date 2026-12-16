import { describe, expect, it } from "vitest";
import { buildAppNavLinks } from "@/lib/domain/app-nav";

describe("buildAppNavLinks", () => {
  it("offers a single start path before the course begins", () => {
    const links = buildAppNavLinks({
      isLoggedIn: false,
      courseStarted: false,
    });
    expect(links.primary.map((link) => link.label)).toEqual(["Empezar"]);
    expect(links.more.map((link) => link.label)).not.toContain("Configuración");
    expect(links.primary.map((link) => link.href)).not.toContain("/learn");
    expect(links.primary.map((link) => link.href)).not.toContain("/progress");
  });

  it("shows the course and settings after it has started", () => {
    const links = buildAppNavLinks({
      isLoggedIn: true,
      courseStarted: true,
      showGuide: true,
    });
    expect(links.primary.map((link) => link.label)).toEqual([
      "Inicio",
      "Curso",
      "Guía",
      "Progreso",
    ]);
    expect(links.mobilePinned.map((link) => link.label)).toEqual([
      "Curso",
      "Guía",
      "Progreso",
    ]);
    expect(links.more.map((link) => link.label)).toContain("Configuración");
    expect(links.more.map((link) => link.label)).not.toContain("Guía");
    expect(links.primary.map((link) => link.href)).not.toContain("/diario");
    expect(links.primary.map((link) => link.href)).not.toContain("/catalog");
  });

  it("keeps the catalog and the diary out of the course bar until each one is offered", () => {
    const locked = buildAppNavLinks({
      isLoggedIn: false,
      courseStarted: true,
      showGuide: true,
      freeMode: false,
      showDiary: false,
    });
    expect(locked.primary.map((link) => link.href)).toEqual([
      "/learn",
      "/guia",
      "/progress",
    ]);
    expect(locked.more.map((link) => link.href)).not.toContain("/catalog");
    expect(locked.more.map((link) => link.href)).not.toContain("/diario");

    const open = buildAppNavLinks({
      isLoggedIn: false,
      courseStarted: true,
      showGuide: true,
      freeMode: true,
      showDiary: true,
    });
    expect(open.primary.map((link) => link.href)).toContain("/diario");
    expect(open.more.map((link) => link.href)).toEqual(
      expect.arrayContaining(["/levels", "/catalog"]),
    );
  });
});
