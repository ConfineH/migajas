import { afterEach, describe, expect, it } from "vitest";
import {
  getContentCache,
  resetContentCacheForTests,
  setContentCache,
} from "@/lib/content-cache";
import { mapLessonRow, mapLevelExamRow } from "@/lib/domain/content-mappers";
import { localizeExercise, localizeLesson } from "@/lib/domain/content-localization";
import { getExerciseById } from "@/lib/domain/exercises";
import { getExamForLevel, getLessonById } from "@/lib/domain/lessons";
import { getRegionById } from "@/lib/domain/regions";
import type { LessonStep } from "@/lib/domain/lessons";

const spain = getRegionById("es");
const dominican = getRegionById("do");

const migratedSteps: LessonStep[] = [
  {
    id: "l1-lesson-4-s1",
    type: "explanation",
    title: "¿Qué es la fibra?",
    body: "Es un tipo de carbohidrato que tu cuerpo no digiere.",
    sourceIds: ["fen"],
  },
  {
    id: "l1-lesson-4-s3",
    type: "example",
    title: "Ejemplo hipotético de etiqueta",
    body: "Etiqueta europea hipotética, por 100 g: hidratos de carbono 40 g y fibra 8 g. Si comes 100 g, cuentas 40 g de hidratos declarados. No calcules 40 − 8.",
  },
  {
    id: "l1-lesson-4-practice",
    type: "practice",
    title: "Practica ahora",
    body: "Comprueba lo aprendido con un ejercicio rápido.",
    exerciseId: "ex-l1-4-eu-label-carbs",
  },
];

describe("European fiber content from Supabase", () => {
  afterEach(() => {
    resetContentCacheForTests();
  });

  it("hydrates the migrated lesson and nivel-1 pool without dropping other lessons", () => {
    const current = getContentCache();
    const lesson = mapLessonRow({
      id: "l1-lesson-4",
      level_id: "nivel-1",
      order_index: 4,
      title: "Fibra en el etiquetado europeo",
      summary: "En una etiqueta europea la fibra no está dentro de los hidratos declarados.",
      steps: migratedSteps,
    });
    const exam = mapLevelExamRow({
      level_id: "nivel-1",
      title: "Examen — Nivel 1",
      description: "Banco de 15",
      exercise_ids: [
        "ex-l1-1-basic-ration",
        "ex-l1-4-eu-label-carbs",
        "n1-ex10-eu-label",
        "n1-ex11",
        "n1-ex12",
      ],
      pool_exercise_ids: [
        "ex-l1-1-basic-ration",
        "ex-l1-4-eu-label-carbs",
        "n1-ex6",
        "n1-ex7",
        "n1-ex8",
        "n1-ex9",
        "n1-ex10-eu-label",
        "n1-ex11",
        "n1-ex12",
        "n1-ex13",
        "n1-ex14",
        "n1-ex15",
        "ex-l1-2-label-reading",
        "ex-l1-3-zero-carb-identify",
        "ex-l1-5-fruit-bread-dairy",
      ],
      questions_per_exam: 5,
    });

    setContentCache({
      foods: current.foods,
      lessons: [
        ...current.lessons.filter((item) => item.id !== "l1-lesson-4"),
        lesson,
      ],
      exams: [
        ...current.exams.filter((item) => item.levelId !== "nivel-1"),
        exam,
      ],
      source: "supabase",
    });

    expect(getContentCache().source).toBe("supabase");
    expect(getLessonById("l1-lesson-1")).toBeDefined();
    const hydrated = getLessonById("l1-lesson-4");
    expect(hydrated?.steps.find((step) => step.id === "l1-lesson-4-s3")?.foodId).toBeUndefined();
    expect(hydrated?.steps.find((step) => step.id === "l1-lesson-4-practice")?.exerciseId).toBe(
      "ex-l1-4-eu-label-carbs",
    );
    const pool = getExamForLevel("nivel-1")?.poolExerciseIds ?? [];
    expect(pool).toHaveLength(15);
    expect(pool).toContain("ex-l1-4-eu-label-carbs");
    expect(pool).toContain("n1-ex10-eu-label");
    expect(pool).not.toContain("ex-l1-4-fiber-net-carbs");
    expect(pool).not.toContain("n1-ex10");
    expect(getExamForLevel("nivel-1")?.questionsPerExam).toBe(5);
    expect(getExerciseById("ex-l1-4-fiber-net-carbs")?.correctAnswer).toBe("3.7");
    expect(getExerciseById("n1-ex10")?.correctAnswer).toBe("4.5");
  });
});

describe("declared carbohydrate answers in both regions", () => {
  it("keeps grams, options, and the correct answer for Spain and the Dominican Republic", () => {
    for (const id of ["ex-l1-4-eu-label-carbs", "n1-ex10-eu-label"] as const) {
      const exercise = getExerciseById(id);
      expect(exercise?.foodId).toBeUndefined();
      const spanish = localizeExercise(exercise!, spain, []);
      const dominicanCopy = localizeExercise(exercise!, dominican, []);

      expect(spanish).toEqual(exercise);
      expect(dominicanCopy.correctAnswer).toBe(exercise?.correctAnswer);
      expect(dominicanCopy.options).toEqual(exercise?.options);
      expect(dominicanCopy.prompt).toMatch(/gramos de hidratos declarados/);
      expect(dominicanCopy.prompt).not.toMatch(/raciones/);
      expect(dominicanCopy.explanation).not.toMatch(/÷ 10|÷ 15/);
    }

    const lesson = getLessonById("l1-lesson-4");
    const localized = localizeLesson(lesson!, dominican, []);
    const example = localized.steps.find((step) => step.id === "l1-lesson-4-s3");
    expect(example?.body).toContain("40 g de hidratos declarados");
    expect(example?.body).not.toMatch(/raciones/);
    expect(example?.body).not.toMatch(/÷ 15|entre 15/);
  });
});
