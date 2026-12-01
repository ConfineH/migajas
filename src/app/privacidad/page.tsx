import Link from "next/link";
import { AppNavBar } from "@/components/AppNavBar";
import { AppPageLayout } from "@/components/layout/AppPageLayout";
import { LEGAL_VERSIONS } from "@/lib/domain/legal-versions";
import { buildPageMetadata, getSiteUrl, PUBLIC_PAGE_SEO } from "@/lib/domain/seo";

export const metadata = buildPageMetadata(PUBLIC_PAGE_SEO.privacidad);

export default function PrivacyPage() {
  const siteUrl = getSiteUrl().replace(/^https:\/\//, "");

  return (
    <>
      <AppNavBar />
      <main className="flex flex-1 flex-col">
        <AppPageLayout className="prose prose-stone py-10">
          <h1 className="font-display">Política de privacidad</h1>
          <p className="text-sm text-muted">
            Versión {LEGAL_VERSIONS.privacy_policy}. Última actualización: 1 de diciembre de 2026.
          </p>
          <p>
            Migajas es una herramienta educativa para aprender a estimar
            carbohidratos. Su contenido está pendiente de validación sanitaria independiente y no sustituye el consejo de un profesional sanitario.
          </p>

          <h2>Quién es el responsable</h2>
          <p>
            El responsable de Migajas ({siteUrl}) es Jose A. Hyeon.
            Puedes contactar en <a href="mailto:hola@migajas.org">hola@migajas.org</a>{" "}
            para consultas sobre tus datos y el ejercicio de tus derechos.
            También puedes reclamar ante la Agencia Española de Protección de Datos ({" "}
            <a
              href="https://www.aepd.es"
              rel="noreferrer"
              className="font-medium text-sage-strong underline-offset-2 hover:underline"
            >
              aepd.es
            </a>
            ).
          </p>

          <h2>Datos que tratamos</h2>
          <ul>
            <li>Cuenta (email, nombre de perfil)</li>
            <li>Progreso del curso y preferencias de región</li>
            <li>
              Datos de salud que usuarios existentes hayan registrado previamente. La incorporación de nuevos registros de seguimiento personal está suspendida
            </li>
            <li>
              Copias de informes enviadas anteriormente a profesionales.
              Los nuevos envíos y la lectura profesional están suspendidos.
              Las copias existentes se conservan para que la persona que las envió
              pueda consultarlas y retirar el acceso desde su cuenta.
            </li>
          </ul>

          <h2>Base legal (RGPD)</h2>
          <ul>
            <li>Servicio educativo (art. 6.1.b)</li>
            <li>
              Datos de salud previamente aportados: consentimiento explícito (art. 9.2.a). Puedes retirarlo desde tu cuenta o escribiendo al contacto indicado
            </li>
            <li>
              Informes compartidos anteriormente: el envío confirmado por la persona (art. 9.2.a). Puedes retirar el acceso o solicitar la supresión. No se admiten nuevos envíos durante esta fase.
            </li>
          </ul>

          <h2>Tus derechos</h2>
          <p>
            Puedes acceder, rectificar, exportar y solicitar la supresión de tus
            datos desde Configuración si has iniciado sesión. También puedes solicitarlo en hola@migajas.org, pedir la limitación u oponerte al tratamiento cuando proceda y reclamar ante la AEPD.
          </p>

          <h2>Contacto y proveedores</h2>
          <p>
            El correo de contacto se recibe mediante el reenvío de Porkbun y se
            gestiona en Gmail. La web utiliza Vercel para el alojamiento y
            Supabase para la autenticación y los datos de las cuentas existentes.
            No envíes historiales, informes ni otros datos de salud por correo.
          </p>
          <p>
            Los datos de una cuenta se conservan mientras esta siga activa o
            hasta que se solicite su supresión, con las limitaciones de las
            obligaciones legales aplicables. Puedes consultar y retirar los
            consentimientos y accesos previamente otorgados desde tu cuenta.
          </p>

          <h2>Cookies</h2>
          <p>
            Usamos cookies técnicas para sesión, progreso y onboarding. No usamos
            cookies publicitarias de terceros en la versión base. Consulta el{" "}
            <Link
              href="/cookies"
              className="font-medium text-sage-strong underline-offset-2 hover:underline"
            >
              inventario de cookies
            </Link>
            .
          </p>

          <h2>Registro de consentimientos</h2>
          <p>
            Si tienes cuenta, conservamos la fecha y versión de los textos
            aceptados y tus decisiones de privacidad. Puedes exportar este
            historial desde Configuración. Las nuevas activaciones del seguimiento
            personal están suspendidas.
          </p>

          <p className="text-sm text-muted">
            El registro de nuevas cuentas está cerrado. Los datos de cuentas existentes no se han borrado por el cambio de dominio. Esta información describe la fase actual de revisión del proyecto.
          </p>

          <p>
            <Link
              href="/onboarding"
              className="font-medium text-sage-strong underline-offset-2 hover:underline"
            >
              Volver a configuración
            </Link>
          </p>
        </AppPageLayout>
      </main>
    </>
  );
}
