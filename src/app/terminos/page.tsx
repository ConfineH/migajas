import Link from "next/link";
import { AppNavBar } from "@/components/AppNavBar";
import { AppPageLayout } from "@/components/layout/AppPageLayout";
import { LEGAL_VERSIONS } from "@/lib/domain/legal-versions";
import { buildPageMetadata, PUBLIC_PAGE_SEO } from "@/lib/domain/seo";

export const metadata = buildPageMetadata(PUBLIC_PAGE_SEO.terminos);

export default function TermsPage() {
  return (
    <>
      <AppNavBar />
      <main className="flex flex-1 flex-col">
        <AppPageLayout className="prose prose-stone py-10">
          <h1 className="font-display">Términos y condiciones</h1>
          <p className="text-sm text-muted">
            Versión {LEGAL_VERSIONS.terms_of_service}. Última actualización: 1 de diciembre de 2026.
          </p>

          <h2>1. Objeto</h2>
          <p>
            Migajas es una herramienta educativa para aprender a estimar
            carbohidratos con comida real. El contenido está pendiente de validación sanitaria independiente y no sustituye el consejo de un profesional sanitario.
          </p>

          <h2>2. Uso aceptable</h2>
          <ul>
            <li>Explorar el material educativo como invitado o revisarlo desde la experiencia profesional. No presentarlo como un recurso con aval sanitario independiente.</li>
            <li>No intentar eludir controles de progreso ni acceder a datos ajenos.</li>
            <li>
              No usar Migajas para diagnóstico, ajuste de medicación ni
              recomendaciones terapéuticas automatizadas.
            </li>
          </ul>

          <h2>3. Seguimiento personal</h2>
          <p>
            El registro de nuevas cuentas, la activación del seguimiento personal,
            los nuevos registros del diario y el intercambio de informes están
            suspendidos. Las cuentas existentes mantienen las opciones disponibles
            de consulta, exportación y retirada de acceso a datos previamente
            aportados. No se deben introducir datos de pacientes para revisar el proyecto.
          </p>

          <h2>4. Limitación de responsabilidad</h2>
          <p>
            El contenido educativo se ofrece &quot;tal cual&quot;. Las decisiones
            sobre tu salud deben tomarse con tu equipo sanitario.
          </p>

          <h2>5. Incidencias y contacto</h2>
          <p>
            Migajas es un proyecto independiente de Jose A. Hyeon.
            Para comunicar errores, incidencias o solicitudes sobre tus datos,
            escribe a <a href="mailto:hola@migajas.org">hola@migajas.org</a>.
            Las solicitudes sobre datos también pueden gestionarse desde
            Configuración en una cuenta existente.
          </p>

          <p className="text-sm text-muted">
            Condiciones de la fase actual de revisión profesional. No se ofrecen servicios clínicos ni se solicita la participación de pacientes en un piloto.
          </p>

          <p>
            <Link
              href="/privacidad"
              className="font-medium text-sage-strong underline-offset-2 hover:underline"
            >
              Política de privacidad
            </Link>
            {" · "}
            <Link
              href="/cookies"
              className="font-medium text-sage-strong underline-offset-2 hover:underline"
            >
              Política de cookies
            </Link>
          </p>
        </AppPageLayout>
      </main>
    </>
  );
}
