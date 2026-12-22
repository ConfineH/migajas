import { describe, expect, it } from "vitest";
import {
  FLASHCARD_SAVE_ERROR,
  JOURNEY_CHECK_ERROR,
  JOURNEY_SAVE_ERROR,
  buildLessonConsultHref,
  examResultActions,
  examResultSummary,
  gradedAttemptResponse,
  lessonStepLabel,
  parseLessonReturnPath,
  parseLessonStepIndex,
  savedExamResponse,
  savedProgressResponse,
} from "@/lib/domain/educational-journey";

describe("educational journey continuity", () => {
  it("names each lesson step without replacing the lesson title", () => {
    expect(lessonStepLabel("explanation")).toBe("Explicación");
    expect(lessonStepLabel("example")).toBe("Ejemplo");
    expect(lessonStepLabel("practice")).toBe("Práctica");
  });

  it("keeps a requested step inside the lesson and ignores junk", () => {
    expect(parseLessonStepIndex("2", 4)).toBe(1);
    expect(parseLessonStepIndex("9", 3)).toBe(2);
    expect(parseLessonStepIndex("0", 3)).toBe(0);
    expect(parseLessonStepIndex("01", 3)).toBe(0);
    expect(parseLessonStepIndex("paso", 3)).toBe(0);
    expect(parseLessonStepIndex(undefined, 3)).toBe(0);
  });

  it("builds a guide link that returns to the same lesson step", () => {
    expect(buildLessonConsultHref("nivel-1", "l1-lesson-4", 1)).toBe(
      "/guia?volver=" +
        encodeURIComponent("/learn/nivel-1/lessons/l1-lesson-4?paso=2"),
    );
    expect(buildLessonConsultHref("../admin", "l1-lesson-4", 0)).toBe("/guia");
  });

  it("accepts only an internal lesson return path", () => {
    expect(
      parseLessonReturnPath("/learn/nivel-1/lessons/l1-lesson-4?paso=2"),
    ).toBe("/learn/nivel-1/lessons/l1-lesson-4?paso=2");
    expect(
      parseLessonReturnPath("https://evil.example/learn/nivel-1/lessons/l1?paso=1"),
    ).toBeNull();
    expect(parseLessonReturnPath("//evil.example/learn/nivel-1/lessons/l1?paso=1")).toBeNull();
    expect(
      parseLessonReturnPath("/learn/nivel-1/lessons/l1-lesson-4?paso=2&next=https://evil.example"),
    ).toBeNull();
    expect(parseLessonReturnPath("/learn/nivel-1/lessons/l1-lesson-4")).toBeNull();
    expect(parseLessonReturnPath("/login?paso=1")).toBeNull();
    expect(parseLessonReturnPath(null)).toBeNull();
  });
});

describe("exam result for the educational pilot", () => {
  it("puts the next level first and keeps catalog secondary after level 1", () => {
    const actions = examResultActions({
      passed: true,
      levelId: "nivel-1",
      nextLevelId: "nivel-2",
      freeModeAlready: false,
    });
    expect(actions.map((action) => action.label)).toEqual([
      "Siguiente nivel",
      "Explorar catálogo",
      "Repaso libre",
      "Todos los niveles",
    ]);
    expect(actions[0]).toMatchObject({
      href: "/learn/nivel-2",
      prominence: "primary",
    });
    expect(actions[1]?.prominence).toBe("secondary");
    expect(examResultSummary({ passed: true, hasNextLevel: true })).toBe("Aprobado.");
  });

  it("offers progress, not another level, after the last exam", () => {
    const actions = examResultActions({
      passed: true,
      levelId: "nivel-5",
      freeModeAlready: true,
    });
    expect(actions[0]).toEqual({
      href: "/progress",
      label: "Ver mi progreso",
      prominence: "primary",
    });
    expect(examResultSummary({ passed: true, hasNextLevel: false })).toBe(
      "Has completado el curso guiado.",
    );
  });

  it("does not offer free mode before it is unlocked", () => {
    const actions = examResultActions({
      passed: true,
      levelId: "nivel-2",
      nextLevelId: "nivel-3",
      freeModeAlready: false,
    });
    expect(actions.map((action) => action.href)).not.toContain("/catalog");
  });

  it("does not certify a failed save or an ungraded response", () => {
    expect(savedExamResponse(403, { error: "Solo un examen en curso puede certificar el nivel." })).toBeNull();
    expect(savedExamResponse(200, { ok: true })).toBeNull();
    expect(
      savedExamResponse(200, {
        completion: { passed: true, correctCount: 4, totalCount: 5 },
      }),
    ).toEqual({ passed: true, correct: 4, total: 5 });
    expect(savedProgressResponse(500, { ok: true })).toBe(false);
    expect(savedProgressResponse(200, { ok: true, progress: {} })).toBe(true);
    expect(gradedAttemptResponse(500, { isCorrect: false, explanation: "x" })).toBeNull();
    expect(
      gradedAttemptResponse(200, { isCorrect: false, explanation: "Mira la etiqueta." }),
    ).toEqual({ isCorrect: false, explanation: "Mira la etiqueta." });
    expect(JOURNEY_SAVE_ERROR).not.toMatch(/certificar|servidor|403/i);
    expect(JOURNEY_CHECK_ERROR).toMatch(/sigue seleccionada/i);
    expect(FLASHCARD_SAVE_ERROR).toMatch(/no aprueban el nivel/i);
  });
});
