import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ExamRunner } from "@/components/ExamRunner";
import { LessonViewer } from "@/components/LessonViewer";
import type { Exercise } from "@/lib/domain/exercises";
import type { Lesson } from "@/lib/domain/lessons";
import {
  JOURNEY_CHECK_ERROR,
  JOURNEY_SAVE_ERROR,
} from "@/lib/domain/educational-journey";

const lesson: Lesson = {
  id: "l1-lesson-1",
  levelId: "nivel-1",
  orderIndex: 1,
  title: "La ración",
  summary: "Relaciona gramos y raciones.",
  steps: [
    {
      id: "s1",
      type: "explanation",
      title: "Qué es una ración",
      body: "Una ración agrupa una cantidad de carbohidratos.",
    },
    {
      id: "s2",
      type: "example",
      title: "Ejemplo con pan",
      body: "El ejemplo usa una cantidad declarada.",
    },
  ],
};

const exercise: Exercise = {
  id: "ex-1",
  levelId: "nivel-1",
  type: "multiple_choice",
  prompt: "¿Cuántos gramos declara la etiqueta?",
  explanation: "La etiqueta declara 40 g.",
  difficulty: "Baja",
  correctAnswer: "40",
  options: [
    { id: "a", label: "40 g", value: "40", isCorrect: true },
    { id: "b", label: "10 g", value: "10", isCorrect: false },
  ],
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("lesson guide return and save failure", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  it("links the guide back to the current step and keeps the lesson title kind visible", () => {
    render(
      <LessonViewer
        lesson={lesson}
        nextHref="/learn/nivel-1/practice/p1"
        exchangeUnitG={10}
        initialStepIndex={1}
        restoreFocus
      />,
    );

    expect(screen.getByRole("heading", { name: "Ejemplo con pan" })).toHaveFocus();
    expect(screen.getAllByText("Ejemplo").length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: "Abrir guía de referencia" })).toHaveAttribute(
      "href",
      "/guia?volver=" +
        encodeURIComponent("/learn/nivel-1/lessons/l1-lesson-1?paso=2"),
    );
  });

  it("does not leave the lesson when the save fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ error: "Completa los pasos anteriores primero." }, { status: 403 })),
    );
    render(
      <LessonViewer
        lesson={{ ...lesson, steps: [lesson.steps[1]!] }}
        nextHref="/learn/nivel-1/practice/p1"
        exchangeUnitG={10}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Ir a la práctica" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(JOURNEY_SAVE_ERROR);
    expect(screen.getByRole("heading", { name: "Ejemplo con pan" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ir a la práctica" })).toBeEnabled();
  });
});

describe("exam result and failed grading", () => {
  it("keeps the chosen answer and does not grade a failed check", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ error: "no" }, { status: 500 })),
    );

    render(
      <ExamRunner
        exercises={[exercise]}
        levelId="nivel-1"
        levelName="Fundamentos"
        nextLevelId="nivel-2"
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "40 g" }));
    fireEvent.click(screen.getByRole("button", { name: "Comprobar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(JOURNEY_CHECK_ERROR);
    expect(screen.getByRole("button", { name: "40 g" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByText("Aprobado.")).not.toBeInTheDocument();
    expect(screen.queryByText(/certificar/i)).not.toBeInTheDocument();
  });

  it("shows the next level before the catalog only after a saved pass", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/api/attempts")) {
          return Response.json({ isCorrect: true, explanation: exercise.explanation });
        }
        return Response.json({
          completion: { passed: true, correctCount: 1, totalCount: 1 },
        });
      }),
    );

    render(
      <ExamRunner
        exercises={[exercise]}
        levelId="nivel-1"
        levelName="Fundamentos"
        nextLevelId="nivel-2"
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "40 g" }));
    fireEvent.click(screen.getByRole("button", { name: "Comprobar" }));
    expect(await screen.findByText("Tu respuesta: 40 g")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Ver resultado" }));

    const next = await screen.findByRole("link", { name: "Siguiente nivel" });
    const catalog = screen.getByRole("link", { name: "Explorar catálogo" });
    expect(next.compareDocumentPosition(catalog) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByText("Aprobado.")).toBeInTheDocument();
    expect(screen.queryByText(/Modo libre desbloqueado/)).not.toBeInTheDocument();
    expect(screen.queryByText(/próxima consulta/i)).not.toBeInTheDocument();
  });

  it("does not show a pass when the result cannot be saved", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/api/attempts")) {
          return Response.json({ isCorrect: true, explanation: exercise.explanation });
        }
        return Response.json(
          { error: "Solo un examen en curso puede certificar el nivel." },
          { status: 403 },
        );
      }),
    );

    render(
      <ExamRunner
        exercises={[exercise]}
        levelId="nivel-5"
        levelName="Integración"
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "40 g" }));
    fireEvent.click(screen.getByRole("button", { name: "Comprobar" }));
    fireEvent.click(await screen.findByRole("button", { name: "Ver resultado" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(JOURNEY_SAVE_ERROR);
    expect(screen.queryByRole("link", { name: "Ver mi progreso" })).not.toBeInTheDocument();
    expect(screen.queryByText(/certificar/i)).not.toBeInTheDocument();
  });
});
