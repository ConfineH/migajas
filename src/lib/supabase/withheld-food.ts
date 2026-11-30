import { CATALOG_WITHHELD_FOOD_IDS, getFoodById } from "@/lib/data/foods";
import { mapFoodRow, type FoodRow } from "@/lib/domain/content-mappers";
import type { FoodItem } from "@/lib/domain/foods";
import { createServiceClient, isServiceRoleConfigured } from "@/lib/supabase/service";

/**
 * Name and portion for an intake row that already exists.
 * The public food list omits a withheld id. The service role reads that one
 * row only when an old entry points at it. It is not added to the picker.
 */
export async function foodForExistingIntake(
  foodId: string,
): Promise<FoodItem | undefined> {
  const cached = getFoodById(foodId);
  if (cached) return cached;
  if (!CATALOG_WITHHELD_FOOD_IDS.has(foodId) || !isServiceRoleConfigured()) {
    return undefined;
  }

  const supabase = createServiceClient();
  const { data } = await supabase
    .from("foods")
    .select("*")
    .eq("id", foodId)
    .maybeSingle();
  if (!data) return undefined;
  return mapFoodRow(data as FoodRow);
}
