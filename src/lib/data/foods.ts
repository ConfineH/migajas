import type { FoodItem } from "@/lib/domain/foods";
import { filterByRegion } from "@/lib/domain/foods";
import { getContentCache } from "@/lib/content-cache";

export function getFoods(): FoodItem[] {
  return getContentCache().foods;
}

export function getFoodsForCountry(foodCountry: string): FoodItem[] {
  return filterByRegion(getFoods(), foodCountry);
}

/**
 * Foods a learner can open as a catalog card.
 * Withheld ids stay in the table so older intake rows and attempts still resolve.
 */
export const CATALOG_WITHHELD_FOOD_IDS = new Set(["es-patata-asada"]);

export function getCatalogFoodsForCountry(foodCountry: string): FoodItem[] {
  return getFoodsForCountry(foodCountry).filter(
    (food) => !CATALOG_WITHHELD_FOOD_IDS.has(food.id),
  );
}

export function getFoodById(id: string): FoodItem | undefined {
  return getFoods().find((food) => food.id === id);
}
