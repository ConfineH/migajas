/**
 * Integración del profesional: indica la práctica entre consultas.
 * No es un directorio de proveedores.
 */

export const PROFESSIONAL_PAGE = {
  path: "/profesionales",
  title: "Para profesionales de la salud — Migajas",
  description:
    "Proyecto educativo de conteo de carbohidratos en revisión profesional. Buscamos orientación de profesionales sanitarios y asociaciones.",
  eyebrow: "Profesionales de la salud",
  headline: "Ayúdanos a revisar Migajas.",
  lead: "Migajas es un proyecto educativo independiente para practicar el conteo de carbohidratos. El contenido todavía no cuenta con una validación sanitaria independiente. Buscamos revisión profesional antes de plantear un piloto.",
  ctaPrimary: "Ver el curso",
  ctaSecondary: "Proponer una revisión",
  audienceHeading: "A quiénes nos dirigimos",
  audienceLead:
    "Queremos contrastar el material con quienes enseñan el conteo de carbohidratos y con asociaciones y entidades que conocen las necesidades educativas.",
} as const;

export const PROFESSIONAL_AUDIENCES = [
  {
    title: "Endocrinología",
    body: "Revisión de la finalidad educativa, los límites del recurso y los posibles riesgos de interpretación.",
  },
  {
    title: "Nutrición clínica",
    body: "Revisión de fuentes, porciones, cantidades y coherencia entre lecciones, ejercicios y fichas.",
  },
  {
    title: "Medicina de familia o de cabecera",
    body: "Orientación sobre las necesidades de aprendizaje y la claridad del material.",
  },
  {
    title: "Enfermería y educación diabetológica",
    body: "Revisión del lenguaje, la progresión y las dificultades habituales al aprender a contar raciones.",
  },
  {
    title: "Entidades públicas de salud",
    body: "Exploración del interés educativo y de los requisitos de una posible evaluación futura. Los paneles y las estadísticas institucionales no están disponibles.",
  },
] as const;

export const PROFESSIONAL_CYCLE_STEPS = [
  {
    title: "Alcance de la revisión",
    body: "Indicas qué materiales y aspectos puedes revisar desde tu experiencia profesional.",
  },
  {
    title: "Exploración del material",
    body: "La persona revisora explora el curso como invitada y puede solicitar una muestra de las lecciones y sus fuentes.",
  },
  {
    title: "Observaciones",
    body: "Preguntas y observaciones sobre el contenido se comentan con el equipo por correo, sin datos de pacientes.",
  },
  {
    title: "Próximos pasos",
    body: "Quien coordina la revisión reúne las observaciones para corregir el material antes de plantear un piloto.",
  },
] as const;

/** Complementos de «el profesional puede». Infinitivos paralelos. */
export const PROFESSIONAL_CAN = [
  "Explorar las lecciones y los ejercicios como invitado.",
  "Señalar dudas, discrepancias y posibles riesgos del contenido.",
  "Solicitar una muestra del material y sus fuentes para una revisión.",
  "Contactar con el equipo en hola@migajas.org.",
] as const;

/** Predicados de «Migajas no…». Tercera persona, mismas formas. */
export const PROFESSIONAL_CANNOT = [
  "No permite nuevos registros en el diario de conteo de carbohidratos ni el intercambio de informes durante esta fase.",
  "No envía datos a la historia clínica.",
  "No indica dosis ni modifica el tratamiento.",
] as const;

export const PROFESSIONAL_SCRIPT =
  "Estamos preparando la revisión profesional de Migajas, un proyecto educativo con comida local. Nos gustaría conocer tu opinión sobre el enfoque y qué materiales convendría revisar antes de plantear un piloto.";

export const PROFESSIONAL_NOT_DIRECTORY =
  "Migajas no publica un directorio de profesionales ni concierta citas. Los nuevos perfiles profesionales, los informes y la mensajería interna están suspendidos.";

export const CONSULT_VISIT_COPY = {
  title: "Para tu próxima consulta",
  empty:
    "Cuando apruebes un nivel, coméntaselo a tu médico, a tu nutricionista o a tu endocrino. Migajas es la práctica entre visitas.",
  withLevel: (levelName: string) =>
    `En la próxima consulta puedes decir: voy por el ${levelName}. Es la práctica entre visitas; las decisiones de tratamiento las tomas con tu equipo de salud.`,
  examPassed: (levelName: string) =>
    `En la próxima consulta puedes decir que aprobaste el ${levelName}.`,
} as const;

export function latestPassedLevelName(
  completions: ReadonlyArray<{ levelId: string; passed: boolean }>,
  levels: ReadonlyArray<{ id: string; name: string }>,
): string | null {
  const passedIds = new Set(
    completions.filter((entry) => entry.passed).map((entry) => entry.levelId),
  );

  for (let index = levels.length - 1; index >= 0; index -= 1) {
    const level = levels[index];
    if (level && passedIds.has(level.id)) {
      return level.name;
    }
  }

  return null;
}

export function consultVisitBody(passedLevelName: string | null): string {
  return passedLevelName
    ? CONSULT_VISIT_COPY.withLevel(passedLevelName)
    : CONSULT_VISIT_COPY.empty;
}
