import { describe, expect, it } from "vitest";
import {
  CATALOG_WITHHELD_FOOD_IDS,
  getCatalogFoodsForCountry,
  getFoodById,
  getFoodsForCountry,
} from "@/lib/data/foods";
import { buildExamSession, poolForNewExam } from "@/lib/domain/exam-session";
import {
  getExerciseById,
  getExercisesForLevel,
} from "@/lib/domain/exercises";
import { getEssentialFlashcardFoodIds } from "@/lib/domain/level-flashcards";
import { getAllLessons, getExamForLevel } from "@/lib/domain/lessons";
import { completeLevel } from "@/lib/domain/progress";
import {
  computeExamScoreFromAttempts,
  validateLevelCompletion,
} from "@/lib/domain/progress-integrity";
import type { Attempt } from "@/lib/domain/attempts";
import type { UserProgress } from "@/lib/domain/progress";

const WITHHELD_EXAM_IDS = [
  "n2-ex4",
  "n3-ex6",
  "n3-ex11",
  "n4-ex5",
  "n4-ex6",
] as const;

describe("withheld catalog card and exam questions", () => {
  it("hides the roasted potato card and keeps its stored figures", () => {
    const stored = getFoodById("es-patata-asada");
    expect(stored?.carbsG).toBe(69);
    expect(stored?.grams).toBe(150);
    expect(CATALOG_WITHHELD_FOOD_IDS.has("es-patata-asada")).toBe(true);

    const listed = getCatalogFoodsForCountry("España").map((food) => food.id);
    const storedIds = getFoodsForCountry("España").map((food) => food.id);
    expect(storedIds).toContain("es-patata-asada");
    expect(listed).not.toContain("es-patata-asada");
    for (const levelId of ["nivel-1", "nivel-2", "nivel-3", "nivel-4", "nivel-5"]) {
      expect(getEssentialFlashcardFoodIds(levelId)).not.toContain(
        "es-patata-asada",
      );
    }
  });

  it("keeps the five prompts for old attempts and drops them from new exams", () => {
    for (const id of WITHHELD_EXAM_IDS) {
      const exercise = getExerciseById(id);
      expect(exercise?.retired, id).toBe(true);
      expect(exercise?.correctAnswer, id).toBeTruthy();
      expect(getExercisesForLevel(exercise!.levelId).map((item) => item.id)).not.toContain(
        id,
      );
    }

    for (const levelId of ["nivel-1", "nivel-2", "nivel-3", "nivel-4", "nivel-5"]) {
      const exam = getExamForLevel(levelId)!;
      expect(exam.poolExerciseIds.length).toBeGreaterThanOrEqual(
        exam.questionsPerExam,
      );
      for (const id of exam.poolExerciseIds) {
        expect(WITHHELD_EXAM_IDS as readonly string[]).not.toContain(id);
        expect(getExerciseById(id)?.retired).not.toBe(true);
      }
      expect(() =>
        buildExamSession(levelId, exam.poolExerciseIds, exam.questionsPerExam, () => 0),
      ).not.toThrow();
    }

    const stalePool = [
      "n2-ex4",
      "n2-ex5",
      "n2-ex8",
      "n2-ex10",
      "n2-ex12",
    ];
    const drawn = buildExamSession("nivel-2", stalePool, 4, () => 0);
    expect(drawn.exerciseIds).not.toContain("n2-ex4");
    expect(poolForNewExam(stalePool)).not.toContain("n2-ex4");

    for (const lesson of getAllLessons()) {
      for (const step of lesson.steps) {
        if (step.type !== "practice" || !step.exerciseId) continue;
        expect(WITHHELD_EXAM_IDS as readonly string[], lesson.id).not.toContain(
          step.exerciseId,
        );
        expect(getExerciseById(step.exerciseId)?.retired, step.exerciseId).not.toBe(
          true,
        );
      }
    }
  });

  it("still scores an in-progress session that already drew a withheld question", () => {
    const session = {
      levelId: "nivel-2",
      exerciseIds: ["n2-ex4", "n2-ex5", "n2-ex8", "n2-ex10"],
      startedAt: "2026-11-01T10:00:00.000Z",
      inProgress: true,
    };
    const attempts: Attempt[] = session.exerciseIds.map((exerciseId, index) => ({
      exerciseId,
      selectedAnswer: getExerciseById(exerciseId)!.correctAnswer,
      isCorrect: true,
      timeSpentMs: 1000,
      createdAt: `2026-11-01T10:0${index + 1}:00.000Z`,
    }));

    expect(computeExamScoreFromAttempts(session, attempts)).toEqual({
      correct: 4,
      total: 4,
      complete: true,
    });

    const progress: UserProgress = {
      completions: [],
      completedLessons: [],
      completedPracticeSteps: [],
      freeModeUnlocked: false,
      activeExamSessions: [session],
    };
    const validation = validateLevelCompletion(progress, attempts, "nivel-2", []);
    expect(validation.ok).toBe(true);
    if (!validation.ok) return;

    const updated = completeLevel(progress, "nivel-2", validation.correct, validation.total);
    expect(updated.completions).toHaveLength(1);
    expect(updated.completions[0]?.passed).toBe(true);
    expect(attempts.map((attempt) => attempt.exerciseId)).toContain("n2-ex4");
    expect(getExerciseById("n2-ex4")?.prompt).toContain("35 g");
  });
});
