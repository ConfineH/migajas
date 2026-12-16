import { PASS_THRESHOLD } from "@/lib/domain/progress";
import type { LessonStepType } from "@/lib/domain/lessons";

const RESOURCE_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const LESSON_PATH = /^\/learn\/[a-z0-9]+(?:-[a-z0-9]+)*\/lessons\/[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const LESSON_STEP_LABELS: Record<LessonStepType, string> = {
  explanation: "Explicación",
  example: "Ejemplo",
  practice: "Práctica",
};

export const JOURNEY_SAVE_ERROR =
  "No se ha podido guardar. No se da este paso por completado. Puedes intentarlo de nuevo.";

export const JOURNEY_CHECK_ERROR =
  "No se ha podido comprobar la respuesta. Sigue seleccionada. Inténtalo de nuevo.";

export const FLASHCARD_SAVE_ERROR =
  "No se ha podido guardar el repaso. Las fichas no aprueban el nivel. Puedes intentarlo de nuevo.";

export function lessonStepLabel(type: LessonStepType): string {
  return LESSON_STEP_LABELS[type];
}

export function parseLessonStepIndex(
  raw: string | undefined,
  stepCount: number,
): number {
  if (!raw || stepCount < 1) return 0;
  if (!/^[1-9][0-9]{0,2}$/.test(raw)) return 0;
  const step = Number(raw);
  return Math.min(step, stepCount) - 1;
}

export function buildLessonConsultHref(
  levelId: string,
  lessonId: string,
  stepIndex: number,
): string {
  if (!RESOURCE_ID.test(levelId) || !RESOURCE_ID.test(lessonId)) return "/guia";
  const paso = Math.max(0, Math.floor(stepIndex)) + 1;
  const back = `/learn/${levelId}/lessons/${lessonId}?paso=${paso}`;
  return `/guia?volver=${encodeURIComponent(back)}`;
}

/**
 * Only a same-site lesson step may come back from the guide.
 * Anything else is dropped so the link cannot leave Migajas.
 */
export function parseLessonReturnPath(
  raw: string | null | undefined,
): string | null {
  if (!raw) return null;
  if (raw.length > 180) return null;
  if (/[\u0000-\u001f\\]/.test(raw)) return null;

  let url: URL;
  try {
    url = new URL(raw, "https://migajas.local");
  } catch {
    return null;
  }

  if (url.origin !== "https://migajas.local") return null;
  if (!LESSON_PATH.test(url.pathname)) return null;

  const keys = [...url.searchParams.keys()];
  if (keys.length !== 1 || keys[0] !== "paso") return null;
  const paso = url.searchParams.get("paso");
  if (!paso || !/^[1-9][0-9]{0,2}$/.test(paso)) return null;

  return `${url.pathname}?paso=${paso}`;
}

export type JourneyActionProminence = "primary" | "secondary" | "quiet";

export interface JourneyAction {
  href: string;
  label: string;
  prominence: JourneyActionProminence;
}

export function examResultActions(input: {
  passed: boolean;
  levelId: string;
  nextLevelId?: string;
  freeModeAlready: boolean;
}): JourneyAction[] {
  if (!input.passed) {
    return [
      {
        href: `/learn/${input.levelId}`,
        label: "Repasar el nivel",
        prominence: "primary",
      },
      { href: "/learn", label: "Todos los niveles", prominence: "quiet" },
    ];
  }

  const actions: JourneyAction[] = [
    input.nextLevelId
      ? {
          href: `/learn/${input.nextLevelId}`,
          label: "Siguiente nivel",
          prominence: "primary",
        }
      : {
          href: "/progress",
          label: "Ver mi progreso",
          prominence: "primary",
        },
  ];

  if (input.levelId === "nivel-1" || input.freeModeAlready) {
    actions.push(
      { href: "/catalog", label: "Explorar catálogo", prominence: "secondary" },
      { href: "/levels", label: "Repaso libre", prominence: "secondary" },
    );
  }

  actions.push({ href: "/learn", label: "Todos los niveles", prominence: "quiet" });
  return actions;
}

export function examResultSummary(input: {
  passed: boolean;
  hasNextLevel: boolean;
}): string {
  if (!input.passed) {
    return `Necesitas al menos ${PASS_THRESHOLD}%. Repasa el nivel e inténtalo de nuevo.`;
  }
  if (!input.hasNextLevel) return "Has completado el curso guiado.";
  return "Aprobado.";
}

export function savedProgressResponse(status: number, body: unknown): boolean {
  if (status < 200 || status >= 300) return false;
  if (!body || typeof body !== "object") return false;
  return (body as { ok?: unknown }).ok === true;
}

export function savedExamResponse(
  status: number,
  body: unknown,
): { passed: boolean; correct: number; total: number } | null {
  if (status < 200 || status >= 300) return null;
  if (!body || typeof body !== "object") return null;
  const completion = (body as { completion?: unknown }).completion;
  if (!completion || typeof completion !== "object") return null;
  const row = completion as Record<string, unknown>;
  if (typeof row.passed !== "boolean") return null;
  if (typeof row.correctCount !== "number" || typeof row.totalCount !== "number") {
    return null;
  }
  if (
    !Number.isInteger(row.correctCount) ||
    !Number.isInteger(row.totalCount) ||
    row.totalCount <= 0 ||
    row.correctCount < 0 ||
    row.correctCount > row.totalCount
  ) {
    return null;
  }
  return {
    passed: row.passed,
    correct: row.correctCount,
    total: row.totalCount,
  };
}

export function gradedAttemptResponse(
  status: number,
  body: unknown,
): { isCorrect: boolean; explanation: string } | null {
  if (status < 200 || status >= 300) return null;
  if (!body || typeof body !== "object") return null;
  const row = body as Record<string, unknown>;
  if (typeof row.isCorrect !== "boolean") return null;
  if (typeof row.explanation !== "string" || row.explanation.trim() === "") {
    return null;
  }
  return { isCorrect: row.isCorrect, explanation: row.explanation };
}
