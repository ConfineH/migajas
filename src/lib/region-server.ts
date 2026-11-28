import {
  DEFAULT_REGION_ID,
  getRegionById,
  resolveActiveRegionId,
  type RegionProfile,
} from "@/lib/domain/regions";
import { getOnboardingState } from "@/lib/onboarding";
import { getAuthUser } from "@/lib/supabase/auth";
import { getUserProfile } from "@/lib/supabase/user-profile";

export async function getActiveRegion(): Promise<RegionProfile> {
  const [state, accountRegionId] = await Promise.all([
    getOnboardingState(),
    readAccountRegionId(),
  ]);
  return getRegionById(
    resolveActiveRegionId({
      accountRegionId,
      onboarding: state,
    }),
  );
}

async function readAccountRegionId(): Promise<string | null> {
  const user = await getAuthUser();
  if (!user) return null;
  const profile = await getUserProfile(user.id);
  return profile?.region_id ?? null;
}

export function getDefaultRegion(): RegionProfile {
  return getRegionById(DEFAULT_REGION_ID);
}
