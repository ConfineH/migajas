import { AppNavBar } from "@/components/AppNavBar";
import { AppPageLayout } from "@/components/layout/AppPageLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { ReferenceGuideClient } from "@/components/reference-guide/ReferenceGuideClient";
import { getCatalogFoodsForCountry } from "@/lib/data/foods";
import { getSourcesForRegion } from "@/lib/domain/content-sources";
import { enrichFoods } from "@/lib/domain/foods";
import { buildReferenceTips } from "@/lib/domain/reference-guide";
import { parseLessonReturnPath } from "@/lib/domain/educational-journey";
import { getFreeModeStatus } from "@/lib/free-mode";
import { requireOnboarding } from "@/lib/onboarding";
import { getActiveRegion } from "@/lib/region-server";

import { buildPageMetadata, PUBLIC_PAGE_SEO } from "@/lib/domain/seo";

export const metadata = buildPageMetadata(PUBLIC_PAGE_SEO.guia);

type Props = {
  searchParams: Promise<{ tab?: string; volver?: string }>;
};

export default async function ReferenceGuidePage({ searchParams }: Props) {
  await requireOnboarding();
  const { tab, volver } = await searchParams;
  const returnHref = parseLessonReturnPath(volver);
  const [region, freeMode] = await Promise.all([
    getActiveRegion(),
    getFreeModeStatus(),
  ]);
  const foods = enrichFoods(
    getCatalogFoodsForCountry(region.foodCountry),
    region.exchangeUnitG,
    region.id,
  );
  const sources = getSourcesForRegion(region.id);

  return (
    <>
      <AppNavBar />
      <main className="flex flex-1 flex-col">
        <AppPageLayout>
          <PageHeader
            title="Guía de referencia"
            description={
              freeMode
                ? "Reglas, fuentes y calculadora. El listado de alimentos está en el catálogo."
                : "Reglas, conversión, fuentes y consulta de alimentos durante el curso."
            }
          />
          <ReferenceGuideClient
            key={region.id}
            foods={foods}
            freeMode={freeMode}
            regionName={region.name}
            regionId={region.id}
            exchangeUnitG={region.exchangeUnitG}
            tips={buildReferenceTips(region.exchangeUnitG, region.name, region.id)}
            sources={sources}
            initialTab={tab === "fuentes" ? "fuentes" : undefined}
            returnHref={returnHref}
          />
        </AppPageLayout>
      </main>
    </>
  );
}
