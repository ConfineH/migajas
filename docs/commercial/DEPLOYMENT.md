# Despliegue — Migajas

## Requisitos

- Cuenta [Vercel](https://vercel.com)
- Proyecto [Supabase](https://supabase.com) (recomendado: región **eu-west-1**)
- Node.js 20+ para desarrollo local y scripts

## 1. Supabase

1. Crear proyecto en `eu-west-1`.
2. En **SQL Editor**, aplicar migraciones en orden desde `supabase/migrations/`.
3. O con CLI local: `supabase link` y `supabase db push`.
4. Generar seed de contenido:
   ```bash
   npm run db:seed
   ```
   Aplicar en remoto (requiere `.env.supabase` con `SUPABASE_ACCESS_TOKEN`):
   ```bash
   npm run db:seed:remote
   ```
   O aplicar el SQL de `supabase/migrations/20260713160000_seed_content.sql` en SQL Editor.
5. Comprobar entorno y smoke automatizado:
   ```bash
   npm run ops:check
   npm run ops:smoke
   ```
6. Configurar **Auth** → URLs del sitio y política de contraseñas (ver `scripts/configure-auth-urls.mjs`):
   - `password_hibp_enabled: true` (HaveIBeenPwned; requiere plan Pro+)
   - `password_min_length: 10`

## 2. Variables de entorno

En Vercel y `.env.local`:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...          # solo servidor — admin + métricas
NEXT_PUBLIC_SITE_URL=https://migajas.org
ADMIN_EMAILS=admin@clinica.com          # editores de contenido
CLINICAL_MODE_ENABLED=true              # false para desactivar diario/export
CRON_SECRET=...                         # secreto para cron de retención (vercel.json)
INTAKE_RETENTION_DAYS=365               # opcional; purge semanal de diario antiguo
```

`vercel.json` programa `GET /api/cron/purge-intake` los domingos a las 03:00 UTC. Sin `CRON_SECRET` el endpoint responde 401.

## 2.1 Dominio canónico

El origen público es `https://migajas.org`. `www.migajas.org` ya responde 308 hacia el ápice en Vercel. Una navegación `GET` o `HEAD` a `migajas.vercel.app` pasa a responder 308 hacia el mismo camino y la misma query en `https://migajas.org` cuando este código llega a producción. `POST`, `PUT`, `PATCH` y `DELETE` se quedan en el alias: un 308 cruzado rompería la server action y no llevaría la cookie del host.

No se redirige si la petición trae una cookie de sesión de Supabase (`sb-…-auth-token`, incluidos los trozos y `code-verifier`), ni en `/auth/callback` ni en `/api/cron/*`. Esas cookies son del host: no viajan a `migajas.org`. Una sesión abierta en `migajas.vercel.app` sigue siendo válida ahí; en el dominio canónico hay que volver a entrar. El progreso guardado en Supabase permanece en la cuenta. El progreso de invitado, el onboarding y el consentimiento de cookies que solo estén en el host antiguo no se copian.

La recuperación de contraseña y el PKCE vuelven al host que guardó la cookie. Un formulario enviado en `migajas.org` usa `https://migajas.org/auth/callback`. Uno enviado en el alias usa `https://migajas.vercel.app/auth/callback`. Un enlace antiguo hacia `/auth/callback` del alias no se redirige, así el intercambio ocurre donde está el `code-verifier`. Google usa el origen de la página por la misma razón.

El fragmento (`#…`) no llega al servidor y no se puede conservar.

Cambios manuales, fuera de este repositorio. No forman parte del despliegue automático:

1. Vercel → proyecto `migajas` → Production `NEXT_PUBLIC_SITE_URL` = `https://migajas.org`, sin barra final. Si el valor cambia, hace falta un redeploy: Next inserta `NEXT_PUBLIC_*` en el build.
2. El mismo valor en Preview, o una URL de preview concreta. No dejes Preview en `https://migajas.vercel.app`.
3. No hace falta tocar DNS ni el registro `www`: el 308 del ápice ya está en el dominio del proyecto. El alias `migajas.vercel.app` no admite el mismo redirect de dominio; lo hace la aplicación.
4. Supabase Auth del proyecto `tqxxdajuguthwljzmqfe`: Site URL `https://migajas.org`. La allow list tiene que incluir `https://migajas.org/**`, `https://migajas.vercel.app/**` y `http://localhost:3000/**`. Conserva el resto de entradas que sigan siendo legítimas. El callback de Google sigue siendo `https://tqxxdajuguthwljzmqfe.supabase.co/auth/v1/callback`.
5. `node scripts/configure-auth-urls.mjs` solo imprime ese ajuste y no llama a Supabase. `--apply` lee la allow list actual, añade las URLs que falten y actualiza solo `site_url` y `uri_allow_list`. No lo lances hasta confirmar el punto anterior.
6. No revoques sesiones ni usuarios. Quien ya tenía sesión en el alias de Vercel entra de nuevo en `https://migajas.org`.
7. Search Console: propiedad `https://migajas.org` y envío de `https://migajas.org/sitemap.xml`.

## 2.2 Fibra y etiquetado europeo

La aplicación en producción lee `lessons` y `level_exams` desde Supabase (`src/lib/content-server.ts`). El texto de cada pregunta vive en el paquete de la aplicación, no en esas tablas. Fusionar el código no cambia la lección que ve el alumno hasta que se aplique la migración.

Lectura del 4 de diciembre de 2026, sin escribir nada: `l1-lesson-4` todavía dice que se puede restar la fibra y el paso del pan integral sigue enlazado a la ficha. El banco de `nivel-1` tiene 15 ids, sortea 5, y las dos listas coinciden; incluye `ex-l1-4-fiber-net-carbs` y `n1-ex10`. Hay 16 lecciones, 5 exámenes y 340 alimentos. `user_learning_state` tiene 4 filas y ninguna cita esas dos preguntas. Aun así la migración no reescribe intentos ni progreso.

Orden, con autorización separada para la base de datos. No ejecutado en este cambio.

1. Desplegar antes la aplicación. Así existen `ex-l1-4-eu-label-carbs` y `n1-ex10-eu-label`, y las preguntas antiguas siguen pudiendo resolverse.
2. Aplicar solo `supabase/migrations/20261204193000_eu_label_fiber.sql`. No usar `npm run db:seed` ni `db:seed:remote`.
3. Volver a leer la lección y el banco. El paso `l1-lesson-4-s3` no tiene ficha y cuenta 40 g declarados. El banco sigue en 15 ids y 5 preguntas, con los ids nuevos en el lugar de los antiguos. El resto de lecciones, alimentos, intentos y progreso no cambia.
4. Si la migración se aplica antes del despliegue, la práctica apunta a un id que el paquete antiguo no tiene.

## 3. Vercel

1. Importar repositorio.
2. Framework: Next.js (detección automática).
3. Añadir variables de entorno.
4. Deploy.

## 4. Smoke test

Automatizado: `npm run ops:smoke` (deploy + admin RPC + diario/export).

Checklist manual opcional:

- [ ] Home carga
- [ ] Onboarding completa (ES o RD)
- [ ] Login funciona (`/login`)
- [ ] Curso `/learn` accesible (RD: casabe/viandas en descripciones)
- [ ] Admin `/admin` solo con `ADMIN_EMAILS`
- [ ] Catálogo tras aprobar nivel 1
- [ ] Diario `/diario` tras nivel 3 + seguimiento personal activo
- [ ] Export CSV/PDF desde diario

## S1 — protección del perfil profesional

Fusionar `main` no aplica SQL. El build de Vercel es `next build`. El workflow `.github/workflows/s1-profile-lock.yml` ejecuta pruebas contra un PostgreSQL desechable y no llama a Supabase. No hay `supabase/config.toml` ni un paso que ejecute `supabase db push`.

Orden exigido, con autorización separada para el paso de base de datos:

1. Validar la migración en un PostgreSQL aislado: `npm run test:profile-lock:integration`.
2. Aplicar únicamente `supabase/migrations/20261124120000_lock_user_profile_professional_columns.sql` en el proyecto autorizado.
3. Comprobar el catálogo: el trigger existe, `authenticated` conserva solo `SELECT`, `INSERT` y `UPDATE`, y un intento de autoasignación ficticio recibe `42501`.
4. Después, desplegar la aplicación. `POST /api/professional/activate` responde 403.

Si el bloqueo desaparece más adelante, reponerlo con `supabase/recovery/s1_reassert_user_profile_professional_lock.sql`. Ese archivo no restaura `GRANT ALL` y no reescribe filas.

## S2 — suspensión de comparticiones profesionales

Fusionar `main` no aplica este SQL. El workflow `.github/workflows/s2-share-suspension.yml` prueba la suspensión en un PostgreSQL desechable y no llama a Supabase ni a Vercel.

Orden, con autorización separada para el paso de base de datos. No ejecutado en este cambio.

1. Validar en un PostgreSQL aislado: `npm run test:share-suspension:integration`.
2. Confirmar que la sesión apunta al proyecto `tqxxdajuguthwljzmqfe` antes de escribir. Aplicar el archivo `supabase/migrations/20261124180000_suspend_professional_shares.sql` tal cual, sin envolverlo en otra transacción. El archivo ya abre una, fija `lock_timeout` a 10s y `statement_timeout` a 30s con `SET LOCAL`, y hace un único `COMMIT` al final. No usar `supabase db push`: el historial remoto no coincide con los archivos locales.
3. Comprobar la función, el trigger, la política de `INSERT` y los privilegios. El SQL no modifica filas. No uses la igualdad del número de contactos o informes como condición: un paciente puede borrar copias durante la operación. El historial de migraciones anterior permanece intacto.
4. Registrar solo `20261124180000`, después de ver el destino y antes de que el comando escriba:

   `supabase migration repair 20261124180000 --status applied --remote=tqxxdajuguthwljzmqfe`

   El destino mostrado tiene que ser `Target: project tqxxdajuguthwljzmqfe`. Si es otro, parar. La versión sin `--remote` no sirve. No reparar ninguna otra versión. Este comando no ejecuta el SQL.
5. Después, desplegar la aplicación. `POST /api/professional/shares`, `PATCH /api/professional/shares` y `POST /api/professional/lookup` responden 403 sin llamar a Supabase. `GET` y `DELETE` de `/api/professional/shares` siguen disponibles.

Si alguien vuelve a conceder `INSERT`, `UPDATE` o `EXECUTE` sobre esas funciones, reponer la suspensión con `supabase/recovery/s2_reassert_share_suspension.sql`. Ese archivo no reabre el envío y no borra filas. La política corregida permanece para que una reapertura futura no recupere la condición tautológica; reaperturar exige un cambio explícito posterior que vuelva a conceder los privilegios.

## 5. Actualizaciones post-licencia

1. Recibir nueva versión del código (tag Git).
2. Aplicar solo migraciones nuevas en `supabase/migrations/`.
3. Regenerar/aplicar seed si cambió contenido.
4. Redeploy en Vercel.

## Alternativa self-host (Fase 2)

No incluida en Fase 1. Contactar al licenciante si el comprador exige infraestructura propia.
