import { AppNavBar } from "@/components/AppNavBar";
import { CatalogClient } from "@/components/CatalogClient";
import { AppPageLayout } from "@/components/layout/AppPageLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { getCatalogFoodsForCountry } from "@/lib/data/foods";
import { enrichFoods } from "@/lib/domain/foods";
import { formatExchangeRule } from "@/lib/domain/regions";
import { requireFreeMode } from "@/lib/free-mode";
import { getActiveRegion } from "@/lib/region-server";

import { NOINDEX_METADATA } from "@/lib/domain/seo";

export const metadata = NOINDEX_METADATA;

export default async function CatalogPage() {
  await requireFreeMode();
  const region = await getActiveRegion();
  const foods = enrichFoods(
    getCatalogFoodsForCountry(region.foodCountry),
    region.exchangeUnitG,
    region.id,
  );

  return (
    <>
      <AppNavBar />
      <main className="flex flex-1 flex-col">
        <AppPageLayout>
          <PageHeader
            title="Catálogo de alimentos"
            description={`Alimentos habituales en ${region.name}. Cada ficha muestra la porción, los gramos, los carbohidratos y las raciones (${formatExchangeRule(region)}).`}
          />
          <CatalogClient
            foods={foods}
            exchangeUnitG={region.exchangeUnitG}
            exchangeRuleLabel={formatExchangeRule(region)}
            regionId={region.id}
          />
        </AppPageLayout>
      </main>
    </>
  );
}
