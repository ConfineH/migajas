import { CATALOG_WITHHELD_FOOD_IDS } from "@/lib/data/foods";
import { getExerciseById } from "./exercises";
import type { EnrichedFoodItem, FoodItem } from "./foods";
import { enrichFoodItem } from "./foods";
import { applyPlainLanguageDo } from "@/lib/domain/plain-language-do";
import { formatRations } from "./rations";
import { getExamForLevel, getLessonsForLevel } from "./lessons";

export type FlashcardMode = "portion" | "carbs" | "rations";

export const FLASHCARD_MODES: FlashcardMode[] = ["portion", "carbs", "rations"];

export interface LevelFlashcard {
  foodId: string;
  mode: FlashcardMode;
}

export interface FlashcardFace {
  front: string;
  back: string;
  hint?: string;
}

export function uniqueFoodIds(ids: (string | undefined)[]): string[] {
  return [...new Set(ids.filter((id): id is string => Boolean(id)))];
}

export function collectLessonFoodIds(levelId: string): string[] {
  const lessons = getLessonsForLevel(levelId);
  const ids: string[] = [];
  for (const lesson of lessons) {
    for (const step of lesson.steps) {
      if (step.foodId) ids.push(step.foodId);
    }
  }
  return uniqueFoodIds(ids);
}

export function collectExamPoolFoodIds(levelId: string): string[] {
  const exam = getExamForLevel(levelId);
  if (!exam) return [];

  return uniqueFoodIds(
    exam.poolExerciseIds.map((exerciseId) => getExerciseById(exerciseId)?.foodId),
  );
}

/** Foods that must appear in fichas: lessons + exam pool. */
export function getEssentialFlashcardFoodIds(levelId: string): string[] {
  return uniqueFoodIds([
    ...collectLessonFoodIds(levelId),
    ...collectExamPoolFoodIds(levelId),
  ]).filter((id) => !CATALOG_WITHHELD_FOOD_IDS.has(id));
}

export function buildLevelFlashcardDeck(levelId: string): LevelFlashcard[] {
  const foodIds = getEssentialFlashcardFoodIds(levelId);
  const cards: LevelFlashcard[] = [];

  for (const foodId of foodIds) {
    for (const mode of FLASHCARD_MODES) {
      cards.push({ foodId, mode });
    }
  }

  return cards;
}

export function getFlashcardFace(
  card: LevelFlashcard,
  food: FoodItem | EnrichedFoodItem,
  exchangeUnitG: number,
  regionId = "es",
): FlashcardFace {
  const enriched = "rations" in food ? food : enrichFoodItem(food, exchangeUnitG);
  const rationsLabel = formatRations(enriched.rations).replace(".", ",");
  const displayName =
    regionId === "do" ? applyPlainLanguageDo(food.name) : food.name;

  switch (card.mode) {
    case "portion":
      return {
        front:
          regionId === "do"
            ? `¿Cuánto ${displayName.toLowerCase()} comes de costumbre?`
            : `¿Cuál es la porción estándar de ${food.name}?`,
        back: `${food.portionText} (${food.grams} g)`,
        hint:
          regionId === "do"
            ? "Piensa en la cantidad del catálogo"
            : "Piensa en la medida habitual del catálogo",
      };
    case "carbs":
      return {
        front:
          regionId === "do"
            ? `¿Cuántos gramos de carbohidratos tiene la cantidad normal de ${displayName.toLowerCase()}?`
            : `¿Cuántos gramos de HC aporta la porción estándar de ${food.name}?`,
        back:
          regionId === "do"
            ? `${food.carbsG} g de carbohidratos`
            : `${food.carbsG} g de HC`,
        hint: `${food.portionText} · ${food.grams} g`,
      };
    case "rations":
      return {
        front:
          regionId === "do"
            ? `La cantidad normal de ${displayName.toLowerCase()} tiene ${food.carbsG} g de carbohidratos. ¿Cuántas raciones son?`
            : `La porción estándar de ${food.name} aporta ${food.carbsG} g de HC. ¿Cuántas raciones son?`,
        back: `${rationsLabel} raciones`,
        hint: `Divide ${food.carbsG} entre ${exchangeUnitG}`,
      };
  }
}

export function getFlashcardsStepId(levelId: string): string {
  return `flashcards-${levelId}`;
}
