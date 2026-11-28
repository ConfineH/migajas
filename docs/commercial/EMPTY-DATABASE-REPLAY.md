# Propuesta: reconstrucción de una base vacía (PR #3)

Fecha: 28 de noviembre de 2026. Árbol: `main` en `a43acaa`. Entorno: PGlite en memoria, con roles `anon`, `authenticated` y `service_role` y un `auth.uid()` de sustitución. Sin conexión a Supabase y sin escribir en los archivos históricos de `supabase/migrations`.

La PR #3 sigue abierta y en borrador. Esta nota no la fusiona y no pide aplicarla en producción.

## Qué falla, y por qué

El orden de los nombres hace dos cosas antes de que existan los objetos que usan.

1. `20260713160000_seed_content.sql` inserta en `level_exams` las columnas `pool_exercise_ids` y `questions_per_exam`. Esas columnas las crea el archivo siguiente, `20260714120000_variable_exams.sql`. En una base vacía el error es: `column "pool_exercise_ids" of relation "level_exams" does not exist`. La reproducción se detiene ahí.

2. Si la semilla ya pasó, `20260714160300_lock_admin_rpc.sql` ejecuta `REVOKE` sobre `public.get_org_dashboard_stats()`. Esa función la crea `20260715160000_commercial_admin_rpc.sql`, dos archivos después. El error es: `function public.get_org_dashboard_stats() does not exist`.

En una base que ya recorrió la historia por otro camino, los dos archivos pueden constar como aplicados. El fallo aparece al repetir la carpeta desde cero, en orden de nombre.

## Qué hace el borrador de la PR #3

Edita los dos archivos históricos: el primero crea las columnas antes del `INSERT`; el segundo revoca solo si la función ya existe. Eso desbloquea el orden. También cambia el texto de dos versiones que producción ya tiene en el historial. El registro del 27 de noviembre de 2026 ya señala que los nombres antiguos del historial remoto no coinciden con los archivos locales. Reescribir esos dos archivos añade otra diferencia de contenido sobre versiones aplicadas. No es un `db push` de una migración nueva: es un cambio de una migración vieja. No se recomienda mientras no haya un sí expreso y un plan para el historial.

## Resolución que se propone

Dejar los archivos históricos como están. Para una base vacía de desarrollo, aplicar en memoria, y solo ahí, dos ajustes antes de ejecutar el archivo problemático:

- Antes de la semilla: `ALTER TABLE public.level_exams ADD COLUMN IF NOT EXISTS pool_exercise_ids jsonb` y `ADD COLUMN IF NOT EXISTS questions_per_exam integer`. La migración siguiente sigue pudiendo marcarlas como obligatorias.
- En el candado del 14 de julio: si `to_regprocedure('public.get_org_dashboard_stats()')` es nulo, no hacer el `REVOKE`. La creación posterior de la función vuelve a revocar `EXECUTE` a `PUBLIC` y a `authenticated` y lo concede a `service_role`.

Eso no es una migración de `supabase/migrations` y no debe enviarse a producción. El script `scripts/empty_database_replay.proposal.cjs` lo hace solo dentro de PGlite.

## Resultado de la prueba local

| Recorrido | Resultado |
| --- | --- |
| Archivos tal como están en `main` | Se detiene en `20260713160000_seed_content.sql` por `pool_exercise_ids` |
| Semilla con el `ALTER` previo, candado sin transformar | `function public.get_org_dashboard_stats() does not exist` |
| Los dos ajustes en memoria | 24 archivos aplicados, ninguna parada. `authenticated` no puede ejecutar `get_org_dashboard_stats()`. `service_role` sí |

Los 24 archivos son los de este `main`. No incluyen una migración que aún no esté en `main`.

## Límites

El `auth.uid()` del script no es el de Supabase. No demuestra políticas contra un proyecto alojado. No repara el historial remoto ya divergente. No toca alimentos, intentos ni datos clínicos. Fusionar la PR #3, editar los archivos viejos o lanzar `db push` sigue pendiente de aprobación.
