import { AppNavBar } from "@/components/AppNavBar";
import { AccountPrivacyPanel } from "@/components/AccountPrivacyPanel";
import { OnboardingFlow } from "@/components/OnboardingFlow";
import { AppPageLayout } from "@/components/layout/AppPageLayout";
import {
  hasPassedNivel3,
  toGuidedProgress,
} from "@/lib/domain/guided-flow";
import { localizeLevel } from "@/lib/domain/content-localization";
import { getLevels } from "@/lib/domain/exercises";
import { resolveHubCourseFocus } from "@/lib/domain/hub-dashboard";
import { resolveOnboardingRegionId } from "@/lib/domain/regions";
import { CLINICAL_SURFACE_SUSPENDED } from "@/lib/domain/user-profile";
import { resolveProgress } from "@/lib/learning-state";
import { getOnboardingState } from "@/lib/onboarding";
import { getActiveRegion, getDefaultRegion } from "@/lib/region-server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { getUserProfile } from "@/lib/supabase/user-profile";

import { buildPageMetadata, PUBLIC_PAGE_SEO } from "@/lib/domain/seo";

export const metadata = buildPageMetadata(PUBLIC_PAGE_SEO.onboarding);

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ region?: string }>;
}) {
  const { region: queryRegion } = await searchParams;
  const state = await getOnboardingState();
  const settingsMode = state?.completed === true;
  let user: { id: string } | null = null;
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    user = (await supabase.auth.getUser()).data.user;
  }
  const profile = user ? await getUserProfile(user.id) : null;
  const progress = await resolveProgress();
  const guidedProgress = toGuidedProgress(progress);
  const region = settingsMode ? await getActiveRegion() : getDefaultRegion();
  const levels = getLevels().map((level) => localizeLevel(level, region));
  const focus = resolveHubCourseFocus(guidedProgress, levels);

  return (
    <>
      <AppNavBar />
      <main className="flex flex-1 flex-col">
        <AppPageLayout>
          {settingsMode && user ? (
            <div className="mb-8">
              <AccountPrivacyPanel />
            </div>
          ) : null}
          <OnboardingFlow
            initialRegionId={resolveOnboardingRegionId({
              accountRegionId: profile?.region_id,
              queryRegion,
              onboardingCompleted: settingsMode,
              state,
            })}
            initialGuestMode={state?.guestMode ?? true}
            initialDailyCarbGoal={
              profile?.daily_carb_goal_g ?? state?.daily_carb_goal_g ?? null
            }
            initialClinicalModeEnabled={profile?.clinical_mode_enabled ?? false}
            isAuthenticated={Boolean(user)}
            canEnableClinicalMode={hasPassedNivel3(guidedProgress)}
            settingsMode={settingsMode}
            postCompleteHref={
              settingsMode ? (focus?.continueHref ?? "/learn") : "/primera-racion"
            }
            clinicalSurfaceSuspended={CLINICAL_SURFACE_SUSPENDED}
          />
        </AppPageLayout>
      </main>
    </>
  );
}
