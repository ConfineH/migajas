import { AppNavBar } from "@/components/AppNavBar";
import { ClinicalAccessMessage } from "@/components/ClinicalModePrompt";
import { DiaryClient, type DiaryEntryView } from "@/components/DiaryClient";
import { AppPageLayout } from "@/components/layout/AppPageLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { requireClinicalAccess } from "@/lib/clinical-access";
import { getCatalogFoodsForCountry, getFoodById } from "@/lib/data/foods";
import { foodForExistingIntake } from "@/lib/supabase/withheld-food";
import { enrichFoods, localizeFoodDisplay } from "@/lib/domain/foods";
import { formatExchangeRule, getRegionById } from "@/lib/domain/regions";
import { CLINICAL_SURFACE_SUSPENDED } from "@/lib/domain/user-profile";
import { listIntakeEntries } from "@/lib/supabase/intake";

import { NOINDEX_METADATA } from "@/lib/domain/seo";

export const metadata = NOINDEX_METADATA;

function getTodayLocalDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default async function DiaryPage() {
  const access = await requireClinicalAccess();
  const today = getTodayLocalDate();

  if (!access.ok) {
    const action =
      access.reason === "auth"
        ? { href: "/login?next=/diario", label: "Iniciar sesión" }
        : access.reason === "nivel"
          ? { href: "/learn", label: "Ir al curso" }
          : access.reason === "opt-in"
            ? { href: "/onboarding", label: "Abrir configuración" }
            : undefined;

    return (
      <>
        <AppNavBar />
        <main className="flex flex-1 flex-col">
          <AppPageLayout className="py-12">
            <ClinicalAccessMessage
              title={
                access.reason === "auth"
                  ? "Inicia sesión para usar el diario"
                  : access.reason === "nivel"
                    ? "Completa el nivel 3 primero"
                    : "Activa el seguimiento personal"
              }
              description={access.error}
              actionHref={action?.href}
              actionLabel={action?.label}
            />
          </AppPageLayout>
        </main>
      </>
    );
  }

  const region = getRegionById(access.profile.region_id);
  const foods = enrichFoods(
    getCatalogFoodsForCountry(region.foodCountry),
    region.exchangeUnitG,
    region.id,
  );
  const rawEntries = await listIntakeEntries(access.user.id, today, today);
  const entries: DiaryEntryView[] = await Promise.all(rawEntries.map(async (entry) => {
    const food = getFoodById(entry.food_id) ?? (await foodForExistingIntake(entry.food_id));
    const displayFood = food ? localizeFoodDisplay(food, region.id) : null;
    return {
      ...entry,
      foodName: displayFood?.name ?? entry.food_id,
      portionText: food?.portionText ?? "",
      editable: entry.local_date === today,
    };
  }));

  return (
    <>
      <AppNavBar />
      <main className="flex flex-1 flex-col">
        <AppPageLayout>
          <PageHeader
            title="Diario de ingesta"
            description={
              CLINICAL_SURFACE_SUSPENDED
                ? "Puedes revisar lo que ya registraste. Los registros nuevos y los informes clínicos están suspendidos."
                : "Registra lo que comes hoy para llevar un seguimiento de carbohidratos."
            }
          />
          <DiaryClient
            initialEntries={entries}
            foods={foods}
            localDate={today}
            dailyGoalG={access.profile.daily_carb_goal_g}
            exchangeRuleLabel={formatExchangeRule(region)}
            exchangeUnitG={region.exchangeUnitG}
            writesSuspended={CLINICAL_SURFACE_SUSPENDED}
          />
        </AppPageLayout>
      </main>
    </>
  );
}
