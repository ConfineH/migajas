# Discrepancias nutricionales pendientes de revisión profesional

Fecha del árbol: 28 de noviembre de 2026. Commit de referencia: `a43acaa` en `main`.

Este documento reúne cifras que ya están en el repositorio y que no coinciden entre sí, o que el registro de auditoría dejó sin dictamen. No elige un valor. No añade ninguna cifra nueva. No es una validación clínica ni cierra la evaluación de la posible brecha de datos.

Regla que el producto enseña hoy, sin que este documento la ratifique: España, 10 g de hidratos = 1 ración; República Dominicana, 15 g = 1 ración. Las raciones de abajo usan la regla de España porque los ejemplos están en ese catálogo.

## Qué se retiró de las lecciones y qué sigue visible

La migración `20261126190000_hold_unreviewed_nutrition_examples.sql` cambia el texto de cuatro lecciones y unos identificadores de examen. No modifica `public.foods`. Los enunciados retirados siguen en el historial de intentos porque el ejercicio antiguo conserva su id.

| Tema | Dónde dejó de enseñarse como dato cerrado | Qué sigue en el catálogo (`foods.json` y, si no hubo otra migración, en la ficha) |
| --- | --- | --- |
| Patata asada | Paso `l2-lesson-2-s1a`: el texto dice que la cifra está en revisión y ya no lleva `foodId` | `es-patata-asada`: 150 g, 69 g de hidratos, porción «1 mediana (150 g)», fibra de la ficha 11,9 g |
| Yogur como etiqueta de 5 g/100 g | Paso `l1-lesson-2-s4` pasa a un ejemplo hipotético, sin ficha | `yogur-natural`: 125 g, 5 g de hidratos, porción «1 unidad» |
| Puré | Paso `l2-lesson-2-s3` ya no usa la cifra del sobre | `es-pure-patata`: 100 g, 15 g de hidratos, porción «1/2 taza» |
| Lentejas de un plato | Paso `l2-lesson-3-s1` ya no usa la cifra retirada | `lentejas-cocidas`: 100 g, 20 g de hidratos. `lentejas-cocidas-200g`: 200 g, 40 g de hidratos |
| Garbanzos y alubias del paso retirado | Paso `l2-lesson-3-s2` ya no usa esas cifras | `garbanzos-cocidos` y `alubias-cocidas`: 100 g, 18 g de hidratos cada uno |

El texto que se retiró, y que no debe volver sin dictamen, decía: patata asada 150 g = 69 g de hidratos (6,9 raciones); yogur 125 g × 5 g/100 g = 6,25 g; puré 100 g ≈ 12 g; lentejas 200 g ≈ 24 g; garbanzos 100 g ≈ 16 g; alubias 100 g ≈ 14 g.

## Fuentes que el propio repositorio ya cita

No se han vuelto a consultar las bases en esta pasada. Lo que sigue es el texto guardado en la ficha o en el registro del 14 de noviembre de 2026.

**Patata asada.** La nota de `es-patata-asada` dice: BEDCA2 f_id 2402, 46 g de hidratos/100 g, agua 47 %; 150 g = 69 g; fibra 7,9 g/100 g, no se suma; la hervida (f_id 2404) en 15,6 g/100 g y 79 % de agua; Murillo 3ª ed. redondea 35 g de alimento = 1 ración y, por encima de ese redondeo, manda BEDCA. El registro del 14 de noviembre anotó, además, 46,06 g/100 g y que ni BEDCA ni Murillo dan la medida «1 mediana = 150 g» para la asada. Murillo 2019 y 2022, según ese registro: 35 g de patata al horno o asada = 1 ración (10 g de hidratos), sin medida habitual. La aritmética 46 g/100 g × 150 g = 69 g es la de la ficha. Lo que no está resuelto es si 150 g asados son «la misma patata» que 150 g hervidos, y qué preparación (entera, en trozos, con piel) describe el f_id 2402.

**Patata hervida, como contraste ya presente en la ficha.** `patata-cocida-150g`: 150 g, 23 g de hidratos. La nota dice 15,4 g/100 g y ≈ 2,3 raciones. No se pide sustituir este valor aquí.

**Yogur natural.** La nota dice a la vez «200 g = 1 ración» y «unidad 125 g = 0,5 raciones». 0,5 raciones son 5 g, que es el `carbsG` guardado. 125/200 de una ración de 10 g serían 6,25 g. El producto no explica cuál de las dos frases manda. No hay f_id de BEDCA en esa nota.

**Puré.** La nota es «Base · 1,5 g fibra/100 g (BEDCA)». No cita f_id ni los 15 g de hidratos. El paso retirado hablaba de ~12 g/100 g para un puré de sobre. Son dos productos o dos fuentes sin conciliar.

**Lentejas.** La nota de `lentejas-cocidas` dice: lentejas hervidas, 50 g = 1 ración, luego 100 g = 2 raciones (20 g). La ficha de 200 g guarda 40 g. El paso retirado decía ~24 g en 200 g (~12 g/100 g). La nota de la semilla antigua de `lentejas-cocidas-200g` decía «12 g HC/100 g».

**Garbanzos y alubias.** La nota dice garbanzo hervido y judías blancas hervidas: 55 g = 1 ración, luego 100 g ≈ 1,8 raciones (18 g). El paso retirado decía ~16 g y ~14 g por 100 g.

**Pan integral.** Siguen a la vez tres textos:

| Lugar | Cantidad | Hidratos | Fibra | Raciones ES si se usa el hidrato total |
| --- | --- | --- | --- | --- |
| Semilla `20260713160000_seed_content.sql`, id `pan-integral-100g` | 100 g | 45 g | nota «8 g fibra/100 g (BEDCA)» | 4,5 |
| Lección `l1-lesson-4`, paso `l1-lesson-4-s3` | 100 g | 45 g totales | 8 g; netos 37 g | 4,5 totales; 3,7 netos |
| Ejercicios activos `ex-l1-4-fiber-net-carbs` y `n1-ex10` | 100 g | 45 g | 8 g en el primero | respuesta 3,7 netos y 4,5 totales |
| `foods.json`, id `pan-integral-100g` | 100 g | 43 g | `fiberG` 8 en la porción | 4,3 si se usara el JSON |

La nota del JSON dice «pan de grano entero ≈ 43 g HC/100 g» y cita Murillo 3ª ed. y BEDCA, sin f_id. No hay una migración posterior a la semilla que cambie 45 por 43. El registro del 27 de noviembre de 2026 decía que producción seguía en 45 g y que la base no tiene columna de fibra. Esta pasada no ha vuelto a leer la base remota. Si el curso se hidrata desde Supabase, la ficha en vivo puede seguir en 45 g mientras el JSON de reserva dice 43 g. Los ejercicios viven en el bundle y puntúan 45 g.

La lección enseña hidratos totales y, en el mismo paso, el cálculo neto. Hace falta decir si 43 g o 45 g es el total que debe puntuar, y si los 8 g de fibra acompañan a esa cantidad.

## Preguntas que todavía puntúan otra cifra que la ficha JSON

Estas preguntas están en el banco del commit `a43acaa`. Una preparación aparte puede sacarlas del sorteo sin poner un número nuevo. El enunciado y la respuesta guardada no cambian, para que un intento antiguo siga leyéndose.

| Id | Enunciado que se puntúa | Respuesta | Ficha JSON enlazada |
| --- | --- | --- | --- |
| `n3-ex6` | 100 g de uvas, 18 g de hidratos | 1,8 raciones | `uvas`: 100 g, 15 g de hidratos, porción «15-17 uvas» |
| `n2-ex4` | 140 g de pasta cocida, 35 g de hidratos | 3,5 raciones | `pasta-cocida-140g`: 140 g, 31 g de hidratos. La nota dice 22,2 g/100 g |
| `n4-ex6` | 300 g de fabada, 30 g de hidratos | 3,0 raciones | `es-fabada`: 300 g, 35 g de hidratos |
| `n3-ex11` | 100 g de guisantes cocidos, 14 g de hidratos | 1,4 raciones | `guisantes-cocidos`: 100 g, 10 g de hidratos |
| `n4-ex5` | 250 ml de gazpacho, ~10 g de hidratos | 1,0 ración | `es-gazpacho`: 300 g, 15 g de hidratos (un bol). A la misma densidad, 250 g serían 12,5 g |

También hay lecciones que repiten esas cifras: `l3-lesson-2` (uvas 18 g/100 g; fresas 100 g ≈ 6 g, mientras `fresas` es 150 g y 10 g), `l3-lesson-1` (zanahoria cruda ≈ 7 g/100 g y hervida ≈ 5 g/100 g; la ficha `zanahoria` es cocida, 80 g y 4 g, es decir 5 g/100 g), `l4-lesson-2` (fabada 30 g) y `l5-lesson-3` (tarta 35–50 g/100 g; la ficha `tarta-cumpleanos` es 100 g y 45 g).

Diferencias de 1 g que este listado no trata como conflicto de fuente: arroz 150 g, el ejercicio `ex-l2-1-rice-pasta-portions` dice 40 g y la ficha guarda 39 g.

## Qué se pide al profesional

Para cada fila, una de estas tres salidas, por escrito:

1. La cifra que puede enseñarse, con la fuente, la porción (gramos o mililitros, crudo o cocido, con o sin piel) y si la ración de España es 10 g de hidratos totales.
2. Retirar el ejemplo hasta que haya fuente, sin inventar un sustituto.
3. Diferir, si la ficha y el examen describen dos alimentos distintos (puré de sobre frente a puré de patata, pan de la semilla frente al del JSON).

No hace falta revisar en este encargo el resto del catálogo. República Dominicana conserva su regla de 15 g sin que este documento la declare validada.

## Qué queda fuera

No se notifican datos a nadie. No se propone un valor de sustitución. No se reescriben intentos ni ingestas. Aplicar en producción cualquiera de las preparaciones de código es una decisión distinta.
