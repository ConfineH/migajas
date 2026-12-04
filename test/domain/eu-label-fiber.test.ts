import { describe, expect, it } from "vitest";
import { getFoodById } from "@/lib/data/foods";
import {
  getAllExercises,
  getExerciseById,
  getExercisesForLevel,
} from "@/lib/domain/exercises";
import { getAllLessons, getExamForLevel } from "@/lib/domain/lessons";

const RETIRED = ["ex-l1-4-fiber-net-carbs", "n1-ex10"] as const;
const ACTIVE = ["ex-l1-4-eu-label-carbs", "n1-ex10-eu-label"] as const;

const SUBTRACTION_RULE =
  /HC netos\s*=|restas la fibra|sin restar fibra|45 g de HC totales/;

describe("European label fiber rule", () => {
  it("teaches the declared carbohydrate and a hypothetical label", () => {
    const lesson = getAllLessons().find((item) => item.id === "l1-lesson-4");
    const steps = Object.fromEntries(
      lesson!.steps.map((step) => [step.id, step]),
    );

    expect(steps["l1-lesson-4-s2"]?.body).toMatch(/no incluye la fibra/i);
    expect(steps["l1-lesson-4-s3"]?.body).toMatch(/etiqueta europea hipotética/i);
    expect(steps["l1-lesson-4-s3"]?.body).toMatch(/cuentas 40 g/);
    expect(steps["l1-lesson-4-s3"]?.body).not.toMatch(/raciones/);
    expect(steps["l1-lesson-4-s3"]?.foodId).toBeUndefined();
    expect(steps["l1-lesson-4-s4"]?.body).toMatch(/no volvemos a descontar la fibra/i);
    expect(steps["l1-lesson-4-practice"]?.exerciseId).toBe(
      "ex-l1-4-eu-label-carbs",
    );
  });

  it("keeps the old answers for stored attempts", () => {
    expect(getExerciseById("ex-l1-4-fiber-net-carbs")?.correctAnswer).toBe(
      "3.7",
    );
    expect(getExerciseById("n1-ex10")?.correctAnswer).toBe("4.5");
    expect(getExerciseById("n1-ex10")?.prompt).toContain("45 g");
    for (const id of RETIRED) {
      expect(getExerciseById(id)?.retired, id).toBe(true);
    }
  });

  it("uses new hypothetical questions in practice and the exam", () => {
    const practice = getExerciseById("ex-l1-4-eu-label-carbs");
    expect(practice?.retired).not.toBe(true);
    expect(practice?.foodId).toBeUndefined();
    expect(practice?.correctAnswer).toBe("40");
    expect(practice?.prompt).toMatch(/etiqueta europea hipotética/i);
    expect(practice?.prompt).not.toMatch(/pan integral/i);

    const examQuestion = getExerciseById("n1-ex10-eu-label");
    expect(examQuestion?.retired).not.toBe(true);
    expect(examQuestion?.foodId).toBeUndefined();
    expect(examQuestion?.correctAnswer).toBe("10");
    expect(examQuestion?.prompt).toMatch(/etiqueta europea hipotética/i);

    const visible = getExercisesForLevel("nivel-1").map((item) => item.id);
    const pool = getExamForLevel("nivel-1")!.poolExerciseIds;
    expect(pool).toHaveLength(15);
    for (const id of RETIRED) {
      expect(visible).not.toContain(id);
      expect(pool).not.toContain(id);
    }
    for (const id of ACTIVE) {
      expect(visible).toContain(id);
    }
    expect(pool).toContain("n1-ex10-eu-label");
    expect(pool).toContain("ex-l1-4-eu-label-carbs");
  });

  it("does not teach subtracting fiber from declared carbs in the active curriculum", () => {
    const lessonText = getAllLessons()
      .flatMap((lesson) => [
        lesson.summary,
        ...lesson.steps.map((step) => `${step.title} ${step.body}`),
      ])
      .join("\n");
    expect(lessonText).not.toMatch(SUBTRACTION_RULE);

    for (const exercise of getAllExercises()) {
      if (exercise.retired) continue;
      const text = `${exercise.prompt} ${exercise.explanation}`;
      expect(text, exercise.id).not.toMatch(SUBTRACTION_RULE);
    }
  });

  it("leaves the wholemeal bread card unchanged", () => {
    const food = getFoodById("pan-integral-100g");
    expect(food?.carbsG).toBe(43);
    expect(food?.grams).toBe(100);
  });
});
