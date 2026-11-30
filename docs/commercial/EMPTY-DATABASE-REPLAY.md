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

## Alternativas

Las cuatro dejan la base de producción como está hasta que alguien apruebe un paso concreto. Ninguna reescribe intentos, alimentos ni datos clínicos. La que está probada en esta rama es la A.

### A. Ajuste solo en local, sin nueva versión en el historial

Es lo que hace `scripts/empty_database_replay.proposal.cjs`. Los archivos de `supabase/migrations` no cambian. Una base vacía de desarrollo aplica, en memoria, el `ALTER` de las dos columnas antes de la semilla y se salta el `REVOKE` mientras la función no exista. La migración posterior crea la función y deja `EXECUTE` solo en `service_role`.

Sirve para reconstruir desde cero en un ordenador de desarrollo. No arregla un `supabase db reset` que ejecute los archivos tal cual, porque ese comando no conoce el ajuste. No añade ni modifica filas en el historial de producción.

### B. Editar los dos archivos históricos (la PR #3, abierta)

La semilla crearía las columnas antes del `INSERT`. El candado revocaría solo si la función ya existe. Un clon vacío pasaría esos dos archivos sin un script aparte.

El coste es que cambia el texto de dos versiones que producción ya tiene registradas. El historial remoto ya no coincide del todo con los nombres locales. Reescribir esos archivos aumenta esa diferencia. Supabase no vuelve a ejecutar una versión ya marcada como aplicada, así que producción no reinsertaría la semilla por el mero hecho de fusionar. El riesgo aparece si alguien repara el historial o reaplica el archivo a mano. Por eso esta vía no se recomienda sin un sí que acepte esa diferencia de historial.

### C. Una migración nueva, con fecha anterior a la semilla, que solo añada columnas

Un archivo nuevo cuyo nombre ordene antes de `20260713160000` y haga `ADD COLUMN IF NOT EXISTS` de `pool_exercise_ids` y `questions_per_exam`. En una base vacía, esa versión corre antes de la semilla y el `INSERT` encuentra las columnas. En producción, `db push` aplicaría solo ese archivo nuevo: añadir una columna que ya existe no cambia datos.

No resuelve el segundo fallo. El `REVOKE` del 14 de julio sigue ejecutándose antes de que exista la función. Hace falta la A o la B para ese archivo, o la D.

### D. Una migración nueva, entre la semilla y el candado, que cree la función solo si falta

Un archivo con versión posterior a la semilla y anterior a `20260714160300` haría `CREATE FUNCTION` únicamente si `get_org_dashboard_stats()` no existe. El `REVOKE` siguiente encontraría la función. La migración de agosto, que ya está en el repo, haría `CREATE OR REPLACE` con el cuerpo real y volvería a dejar el permiso en `service_role`.

En producción la función ya existe, así que el `CREATE` condicional no la sustituye. En una base vacía sí crea un cuerpo provisional, que la migración posterior reemplaza.

Sigue sin arreglar la semilla. Tiene que ir con la C. Y mete dos versiones nuevas en el historial: producción las aplicaría en el próximo `db push`. El cuerpo provisional no puede quedar como la función real si la migración posterior no llega a ejecutarse. Por eso no se deja escrita en esta rama: haría falta revisar el cuerpo provisional contra `20260715160000_commercial_admin_rpc.sql` antes de añadir esos archivos.

### Qué no hacer

No borrar versiones ya aplicadas para «empezar de cero» en el proyecto alojado. No ejecutar la semilla otra vez sobre esa base: el `INSERT` repetiría alimentos y lecciones. No usar la A como si fuera una migración de producción.

## Límites

El `auth.uid()` del script no es el de Supabase. No demuestra políticas contra un proyecto alojado. No repara el historial remoto ya divergente. No toca alimentos, intentos ni datos clínicos. Fusionar la PR #3, editar los archivos viejos o lanzar `db push` sigue pendiente de aprobación.
