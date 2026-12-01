import { redirect } from "next/navigation";
import { AppNavBar } from "@/components/AppNavBar";
import { HomeBackgroundBlobs } from "@/components/home/HomeBackgroundBlobs";
import { HomeFeatures, HomeHero } from "@/components/home/HomeAnimated";
import { HomeProfessionalBand } from "@/components/home/HomeProfessionalBand";
import { JsonLd } from "@/components/seo/JsonLd";
import { HERO_COPY } from "@/lib/domain/brand-positioning";
import { buildHomeHeroCtas } from "@/lib/domain/hub-dashboard";
import {
  buildCourseJsonLd,
  buildOrganizationJsonLd,
  buildPageMetadata,
  getSiteUrl,
  PUBLIC_PAGE_SEO,
} from "@/lib/domain/seo";
import { getAuthUser } from "@/lib/supabase/auth";

export const metadata = buildPageMetadata(PUBLIC_PAGE_SEO.home);

export default async function Home() {
  const user = await getAuthUser();
  if (user) {
    redirect("/inicio");
  }

  const siteUrl = getSiteUrl();
  const ctas = buildHomeHeroCtas({
    isLoggedIn: false,
    onboardingDone: false,
    continueHref: null,
    startLabel: HERO_COPY.ctaPrimary,
  });

  return (
    <>
      <JsonLd data={buildOrganizationJsonLd(siteUrl)} />
      <JsonLd data={buildCourseJsonLd(siteUrl)} />
      <HomeBackgroundBlobs />
      <AppNavBar />
      <main className="relative mx-auto flex w-full max-w-5xl flex-1 flex-col px-5 pb-20 pt-8 sm:px-8 sm:pt-12">
        <HomeHero ctas={ctas} />
        <aside aria-label="Estado del proyecto" className="callout-sage mt-8 text-sm leading-relaxed">
          <p className="font-medium text-foreground">Proyecto en revisión profesional</p>
          <p className="mt-2 text-muted">
            El contenido todavía no cuenta con una validación sanitaria independiente.
            Puedes explorar el curso como invitado. El registro de cuentas nuevas,
            el seguimiento personal y el intercambio de informes están suspendidos.
          </p>
        </aside>
        <HomeFeatures />
        <HomeProfessionalBand />
      </main>
    </>
  );
}
