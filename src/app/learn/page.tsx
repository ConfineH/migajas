import Link from "next/link";
import { AppNavBar } from "@/components/AppNavBar";
import { ClinicalModePrompt } from "@/components/ClinicalModePrompt";
import { CourseLevelList } from "@/components/CourseLevelList";
import { AppPageLayout } from "@/components/layout/AppPageLayout";
import { LearnAnimatedSection } from "@/components/learn/LearnAnimated";
import { PageHeader } from "@/components/ui/PageHeader";
import { canShowClinicalPrompt } from "@/lib/clinical-access";
import { isFreeModeUnlocked, toGuidedProgress } from "@/lib/domain/guided-flow";
import { resolveProgress } from "@/lib/learning-state";
import { getActiveRegion } from "@/lib/region-server";

import { buildPageMetadata, PUBLIC_PAGE_SEO } from "@/lib/domain/seo";

export const metadata = buildPageMetadata(PUBLIC_PAGE_SEO.learn);

export const dynamic = "force-dynamic";

export default async function LearnPage() {
  const [stored, clinicalPrompt, region] = await Promise.all([
    resolveProgress(),
    canShowClinicalPrompt(),
    getActiveRegion(),
  ]);
  const progress = toGuidedProgress(stored);
  const freeMode = isFreeModeUnlocked(progress);

  return (
    <>
      <AppNavBar />
      <main className="flex flex-1 flex-col">
        <AppPageLayout>
          <PageHeader
            title="Curso guiado"
            description="Cinco niveles con lecciones, práctica y examen. Avanza paso a paso."
          />

          {clinicalPrompt.show ? <ClinicalModePrompt /> : null}

          <LearnAnimatedSection>
            <CourseLevelList progress={progress} region={region} />
          </LearnAnimatedSection>

          {freeMode ? (
            <div className="callout-sage mt-6">
              <p className="font-semibold text-foreground">También puedes consultar</p>
              <p className="mt-1 text-pretty text-sm text-muted">
                El{" "}
                <Link
                  href="/catalog"
                  className="font-semibold text-sage-strong underline-offset-2 hover:underline"
                >
                  catálogo
                </Link>{" "}
                y el{" "}
                <Link
                  href="/levels"
                  className="font-semibold text-sage-strong underline-offset-2 hover:underline"
                >
                  repaso libre
                </Link>{" "}
                están disponibles. El curso sigue en el nivel que te toca.
              </p>
            </div>
          ) : null}
        </AppPageLayout>
      </main>
    </>
  );
}
