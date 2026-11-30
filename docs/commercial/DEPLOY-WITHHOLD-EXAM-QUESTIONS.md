# Despliegue coordinado: preguntas retiradas y ficha de patata asada

Preparado para la PR que retira cinco preguntas del sorteo y oculta `es-patata-asada` en el catálogo y la guía. No aplica nada por sí solo. No fusionar ni ejecutar el SQL hasta una aprobación expresa.

## Qué tiene que ir junto

La aplicación y la migración `20261128120000_withhold_disputed_exam_questions.sql` describen el mismo banco. El orden que no vuelve a sortear las preguntas aunque la base tarde un momento es: **primero la aplicación, después el SQL**.

La aplicación, al abrir un examen nuevo, descarta los ids marcados como retirados aunque el banco guardado en la base todavía los tenga. Una sesión ya empezada no se reescribe: sigue con los ids que sacó.

Si el SQL entrara antes que la aplicación, la aplicación vieja seguiría sorteando lo que la base aún no hubiera limpiado, o al revés: la base ya no los tiene y la aplicación vieja tampoco los filtra si lee un banco a medias. Por eso no se aplica el SQL en una ventana en la que la aplicación vieja siga sirviendo el tráfico.

## Antes de tocar producción

1. Anotar el commit que está en `migajas.vercel.app` y la última versión de `supabase_migrations` del proyecto.
2. Contar, sin modificar filas, los intentos cuyo `exerciseId` sea `n2-ex4`, `n3-ex6`, `n3-ex11`, `n4-ex5` o `n4-ex6`, y las sesiones en curso que los contengan.
3. Leer `carbs_g` y `grams` de `es-patata-asada`. Tienen que seguir en 69 y 150. Esta migración no los cambia.
4. Confirmar que el banco de nivel 2, 3 y 4, después de quitar esos ids, sigue teniendo al menos tantas preguntas como el examen sortea (4).

## Despliegue

1. Fusionar y desplegar solo la aplicación. Esperar a que el alias de producción apunte al commit nuevo.
2. Con un invitado, abrir un examen nuevo de nivel 2, 3 y 4 (o leer la sesión que acaba de guardarse) y comprobar que ninguno de los cinco ids está en `exerciseIds`.
3. Abrir el catálogo y la guía, buscar «patata asada» y comprobar que esa ficha no sale. La patata hervida y la frita pueden seguir.
4. Aplicar entonces, en una transacción, solo ese archivo SQL. No usar `db push` de toda la carpeta.
5. Volver a leer el banco de `level_exams` y el mismo `carbs_g` de la patata. Los intentos contados en el paso 2 no han cambiado de número ni de `isCorrect`.

## Después

- Un intento antiguo de `n2-ex4` sigue mostrando el enunciado de los 35 g. No se recalifica.
- No hay URL pública de ficha (`/catalog` no tiene una ruta por alimento). La búsqueda del catálogo y de la guía solo mira la lista ya filtrada.
- El diario, si la persona aún puede abrirlo, sigue listando el alimento para no romper una ingesta ya guardada. La fila también sigue legible por la API de Supabase con la clave anónima, porque esta PR no borra la fila ni cambia el permiso de lectura. Eso es un resto consciente: la ficha deja de ofrecerse en el curso y el catálogo, no desaparece de la base.
- El admin sigue viendo el alimento y el ejercicio. No es la superficie del alumno.

## Recuperación

No se edita el archivo de migración ya aplicado. Para volver a sortear esas preguntas hace falta una migración nueva que reincorpore los ids, y un despliegue de aplicación que quite la marca de retirado. Hasta entonces, revertir solo la aplicación vuelve a mostrar la ficha en el catálogo. Revertir solo el SQL, con la aplicación nueva todavía en producción, no las vuelve a sortear: el filtro de la aplicación las sigue dejando fuera. La patata no se ha borrado, así que no hay que restaurar su cifra.
