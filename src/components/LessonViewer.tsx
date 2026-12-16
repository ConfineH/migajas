"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/Button";
import { LessonStepFootnotes } from "@/components/content-sources/LessonStepFootnotes";
import { FoodNutritionExtras } from "@/components/FoodNutritionExtras";
import { ProgressBar } from "@/components/ui/ProgressBar";
import type { Lesson } from "@/lib/domain/lessons";
import { getExplanationSteps } from "@/lib/domain/lessons";
import { getFoodById } from "@/lib/data/foods";
import { enrichFoodItem, formatHabitualMeasure } from "@/lib/domain/foods";
import {
  JOURNEY_SAVE_ERROR,
  buildLessonConsultHref,
  lessonStepLabel,
  savedProgressResponse,
} from "@/lib/domain/educational-journey";
import { formatRations } from "@/lib/domain/rations";

interface LessonViewerProps {
  lesson: Lesson;
  nextHref: string;
  exchangeUnitG: number;
  initialStepIndex?: number;
  restoreFocus?: boolean;
}

export function LessonViewer({
  lesson,
  nextHref,
  exchangeUnitG,
  initialStepIndex = 0,
  restoreFocus = false,
}: LessonViewerProps) {
  const contentSteps = getExplanationSteps(lesson);
  const [stepIndex, setStepIndex] = useState(() =>
    Math.min(Math.max(initialStepIndex, 0), Math.max(contentSteps.length - 1, 0)),
  );
  const [completing, setCompleting] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const stepHeadingRef = useRef<HTMLHeadingElement>(null);
  const step = contentSteps[stepIndex];
  const isLast = stepIndex >= contentSteps.length - 1;
  const progressPct = Math.round(
    ((stepIndex + 1) / contentSteps.length) * 100,
  );

  useEffect(() => {
    if (!restoreFocus) return;
    stepHeadingRef.current?.focus();
  }, [restoreFocus]);

  useEffect(() => {
    const url = new URL(window.location.href);
    const next = String(stepIndex + 1);
    if (url.searchParams.get("paso") === next) return;
    url.searchParams.set("paso", next);
    window.history.replaceState(null, "", `${url.pathname}?${url.searchParams.toString()}`);
  }, [stepIndex]);

  async function finishLesson() {
    setCompleting(true);
    setSaveError(null);
    try {
      const res = await fetch("/api/guided", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "complete-lesson", id: lesson.id }),
      });
      const data = await res.json().catch(() => null);
      if (!savedProgressResponse(res.status, data)) {
        setSaveError(JOURNEY_SAVE_ERROR);
        return;
      }
      window.location.href = nextHref;
    } catch {
      setSaveError(JOURNEY_SAVE_ERROR);
    } finally {
      setCompleting(false);
    }
  }

  if (!step) return null;

  return (
    <div className="space-y-6">
      <div>
        <div className="mb-1.5 flex justify-between text-sm text-muted">
          <span>
            Paso {stepIndex + 1} de {contentSteps.length}
          </span>
          <span>{lessonStepLabel(step.type)}</span>
        </div>
        <ProgressBar percent={progressPct} />
      </div>

      <article className="feature-card p-6">
        <p className="text-sm font-medium text-sage-strong">
          {lessonStepLabel(step.type)}
        </p>
        <h2
          ref={stepHeadingRef}
          tabIndex={-1}
          className="mt-2 font-display text-xl font-medium text-foreground outline-none"
        >
          {step.title}
        </h2>
        <p className="mt-4 leading-relaxed text-muted">{step.body}</p>
        {step.foodId ? (
          <FoodExample foodId={step.foodId} exchangeUnitG={exchangeUnitG} />
        ) : null}
        <LessonStepFootnotes step={step} />
      </article>

      <p className="text-center text-sm text-muted">
        ¿Necesitas consultar porciones o la tabla de conversión?{" "}
        <Link
          href={buildLessonConsultHref(lesson.levelId, lesson.id, stepIndex)}
          className="font-medium text-sage-strong underline-offset-2 hover:underline"
        >
          Abrir guía de referencia
        </Link>
      </p>

      {saveError ? (
        <p role="alert" className="text-center text-sm text-terracotta-dark">
          {saveError}
        </p>
      ) : null}

      <div className="flex justify-between gap-3">
        {stepIndex > 0 ? (
          <Button variant="ghost" onClick={() => setStepIndex((i) => i - 1)}>
            Anterior
          </Button>
        ) : (
          <span />
        )}
        {!isLast ? (
          <Button onClick={() => setStepIndex((i) => i + 1)}>Siguiente</Button>
        ) : (
          <Button
            onClick={finishLesson}
            disabled={completing}
            className={completing ? "opacity-50" : ""}
          >
            {completing ? "Guardando…" : "Ir a la práctica"}
          </Button>
        )}
      </div>
    </div>
  );
}

function FoodExample({
  foodId,
  exchangeUnitG,
}: {
  foodId: string;
  exchangeUnitG: number;
}) {
  const food = getFoodById(foodId);
  if (!food) return null;
  const enriched = enrichFoodItem(food, exchangeUnitG);
  const habitualLine = formatHabitualMeasure(enriched, exchangeUnitG);

  return (
    <div className="mt-6 rounded-xl bg-sage-light/70 p-4">
      <p className="text-sm font-medium text-sage-strong">{enriched.name}</p>
      <dl className="mt-2 grid grid-cols-3 gap-2 text-sm">
        <div>
          <dt className="text-muted">Porción</dt>
          <dd className="font-medium text-foreground">{enriched.portionText}</dd>
        </div>
        <div>
          <dt className="text-muted">HC</dt>
          <dd className="font-medium text-foreground">{enriched.carbsG} g</dd>
        </div>
        <div>
          <dt className="text-muted">Raciones</dt>
          <dd className="font-display font-medium text-sage-strong">
            {formatRations(enriched.rations)}
          </dd>
        </div>
      </dl>
      {habitualLine ? (
        <p className="mt-3 text-sm text-muted">Medida habitual: {habitualLine}</p>
      ) : null}
      <FoodNutritionExtras food={enriched} compact />
    </div>
  );
}
