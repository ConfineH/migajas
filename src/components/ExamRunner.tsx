"use client";

import { useState, useRef } from "react";
import { Button } from "@/components/Button";
import { ProgressBar } from "@/components/ui/ProgressBar";
import {
  exerciseTypeLabels,
  type Exercise,
} from "@/lib/domain/exercises";
import {
  JOURNEY_CHECK_ERROR,
  JOURNEY_SAVE_ERROR,
  examResultActions,
  examResultSummary,
  gradedAttemptResponse,
  savedExamResponse,
} from "@/lib/domain/educational-journey";

interface ExamRunnerProps {
  exercises: Exercise[];
  levelId: string;
  levelName: string;
  nextLevelId?: string;
  freeModeAlready?: boolean;
}

type Feedback = { isCorrect: boolean; explanation: string } | null;

export function ExamRunner({
  exercises,
  levelId,
  levelName,
  nextLevelId,
  freeModeAlready = false,
}: ExamRunnerProps) {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [submitting, setSubmitting] = useState(false);
  const [finished, setFinished] = useState(false);
  const [score, setScore] = useState({ correct: 0, total: 0 });
  const [passed, setPassed] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const startTime = useRef<number | null>(null);

  const exercise = exercises[index];
  const progressPct = ((index + (feedback ? 1 : 0)) / exercises.length) * 100;

  function getStartTime() {
    if (startTime.current === null) startTime.current = Date.now();
    return startTime.current;
  }

  async function submitAnswer() {
    if (!selected || !exercise) return;
    setSubmitting(true);
    const timeSpentMs = Date.now() - getStartTime();

    setSaveError(null);
    try {
      const res = await fetch("/api/attempts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          exerciseId: exercise.id,
          selectedAnswer: selected,
          timeSpentMs,
        }),
      });
      const data = await res.json().catch(() => null);
      const graded = gradedAttemptResponse(res.status, data);
      if (!graded) {
        setSaveError(JOURNEY_CHECK_ERROR);
        return;
      }
      setFeedback(graded);
      setScore((s) => ({
        correct: s.correct + (graded.isCorrect ? 1 : 0),
        total: s.total + 1,
      }));
    } catch {
      setSaveError(JOURNEY_CHECK_ERROR);
    } finally {
      setSubmitting(false);
    }
  }

  async function finishExam() {
    setSubmitting(true);
    setSaveError(null);
    try {
      const res = await fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ levelId }),
      });
      const data = await res.json().catch(() => null);
      const saved = savedExamResponse(res.status, data);
      if (!saved) {
        setSaveError(JOURNEY_SAVE_ERROR);
        return;
      }
      setScore({ correct: saved.correct, total: saved.total });
      setPassed(saved.passed);
      setFinished(true);
    } catch {
      setSaveError(JOURNEY_SAVE_ERROR);
    } finally {
      setSubmitting(false);
    }
  }

  function nextExercise() {
    if (index + 1 >= exercises.length) {
      void finishExam();
      return;
    }
    setIndex((i) => i + 1);
    setSelected(null);
    setFeedback(null);
    startTime.current = null;
  }

  if (finished) {
    const pct = Math.round((score.correct / score.total) * 100);
    const actions = examResultActions({
      passed,
      levelId,
      nextLevelId,
      freeModeAlready: freeModeAlready || (levelId === "nivel-1" && passed),
    });
    return (
      <div className="space-y-6 text-center">
        <div className={passed ? "callout-sage p-8" : "rounded-2xl bg-terracotta-soft/30 p-8"}>
          <p className="text-sm font-medium text-muted">Resultado del examen</p>
          <p
            className={`mt-4 font-display text-5xl font-medium tabular-nums ${
              passed ? "text-sage-strong" : "text-terracotta-dark"
            }`}
          >
            {score.correct}/{score.total}
          </p>
          <p className="mt-2 text-lg text-muted">{pct}% de aciertos</p>
          <p className="mt-4 text-sm font-medium text-foreground">
            {examResultSummary({ passed, hasNextLevel: Boolean(nextLevelId) })}
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-center">
          {actions.map((action) => (
            <Button
              key={action.href}
              href={action.href}
              variant={
                action.prominence === "primary"
                  ? "primary"
                  : action.prominence === "secondary"
                    ? "secondary"
                    : "ghost"
              }
            >
              {action.label}
            </Button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-terracotta-soft/25 px-4 py-2 text-sm font-medium text-terracotta-dark">
        Examen — {levelName}
      </div>

      <div>
        <div className="mb-1.5 flex justify-between text-sm text-muted">
          <span>
            Pregunta {index + 1} de {exercises.length}
          </span>
          <span>{exerciseTypeLabels[exercise.type]}</span>
        </div>
        <ProgressBar percent={progressPct} />
      </div>

      <div className="feature-card p-6">
        <h2 className="font-display text-xl font-medium text-foreground">
          {exercise.prompt}
        </h2>

        <ul className="mt-6 space-y-3">
          {exercise.options.map((option) => (
            <li key={option.id}>
              <button
                type="button"
                disabled={Boolean(feedback) || submitting}
                aria-pressed={selected === option.value}
                onClick={() => setSelected(option.value)}
                className={`choice-button ${
                  selected === option.value ? "choice-button-selected" : ""
                }`}
              >
                {option.label}
              </button>
            </li>
          ))}
        </ul>

        {saveError ? (
          <p role="alert" className="mt-4 text-sm text-terracotta-dark">
            {saveError}
          </p>
        ) : null}

        {feedback ? (
          <div
            className={
              feedback.isCorrect ? "feedback-correct mt-6" : "feedback-wrong mt-6"
            }
          >
            <p
              className={`text-lg font-medium ${
                feedback.isCorrect ? "text-sage-strong" : "text-red-700"
              }`}
            >
              {feedback.isCorrect ? "Correcto" : "Incorrecto"}
            </p>
            <p className="mt-2 text-sm text-foreground">
              Tu respuesta:{" "}
              {exercise.options.find((option) => option.value === selected)?.label}
            </p>
            <p className="mt-2 text-muted">{feedback.explanation}</p>
          </div>
        ) : null}
      </div>

      <div className="flex justify-center">
        {!feedback ? (
          <Button
            onClick={submitAnswer}
            disabled={!selected || submitting}
            className={
              !selected || submitting ? "opacity-50 pointer-events-none" : ""
            }
          >
            {submitting ? "Comprobando…" : "Comprobar"}
          </Button>
        ) : (
          <Button onClick={nextExercise} disabled={submitting}>
            {index + 1 >= exercises.length
              ? submitting
                ? "Guardando…"
                : "Ver resultado"
              : "Siguiente"}
          </Button>
        )}
      </div>
    </div>
  );
}
