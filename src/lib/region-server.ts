import {
  DEFAULT_REGION_ID,
  getRegionById,
  resolveActiveRegionAvailability,
  type RegionProfile,
} from "@/lib/domain/regions";
import { getOnboardingState } from "@/lib/onboarding";
import { getAuthUser } from "@/lib/supabase/auth";
import { readUserProfile } from "@/lib/supabase/user-profile";

export class AccountRegionUnavailableError extends Error {
  constructor() {
    super("No se pudo leer la región de la cuenta.");
    this.name = "AccountRegionUnavailableError";
  }
}

export async function getActiveRegion(): Promise<RegionProfile> {
  const [state, user] = await Promise.all([
    getOnboardingState(),
    getAuthUser(),
  ]);
  const profileRead = user ? await readUserProfile(user.id) : null;
  const resolved = resolveActiveRegionAvailability({
    authenticated: Boolean(user),
    profileRead: profileRead?.status ?? "missing",
    accountRegionId:
      profileRead?.status === "ok" ? profileRead.profile.region_id : null,
    onboarding: state,
  });
  if (!resolved.available) throw new AccountRegionUnavailableError();
  return getRegionById(resolved.regionId);
}

export function getDefaultRegion(): RegionProfile {
  return getRegionById(DEFAULT_REGION_ID);
}
