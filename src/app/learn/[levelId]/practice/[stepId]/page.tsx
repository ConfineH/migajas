import { notFound } from "next/navigation";
import { AppNavBar } from "@/components/AppNavBar";
import { SingleExercise } from "@/components/SingleExercise";
import { AppPageLayout } from "@/components/layout/AppPageLayout";
import { LearnSectionHeader } from "@/components/layout/LearnSectionHeader";
import { getRegionalContentContext } from "@/lib/content-for-region";
import { localizeExercise, localizeLesson } from "@/lib/domain/content-localization";
import { getLessonForPracticeStep } from "@/lib/domain/guided-flow";
import { getExerciseById, getLevelById } from "@/lib/domain/exercises";

interface Props {
  params: Promise<{ levelId: string; stepId: string }>;
}

export default async function PracticePage({ params }: Props) {
  const { levelId, stepId } = await params;
  const level = getLevelById(levelId);
  if (!level) notFound();

  const practice = getLessonForPracticeStep(stepId, levelId);
  const exerciseId = practice?.step.exerciseId;
  if (!practice || !exerciseId) notFound();

  const exercise = getExerciseById(exerciseId);
  if (!exercise) notFound();

  const { region, foods } = await getRegionalContentContext();
  const localizedExercise = localizeExercise(exercise, region, foods);
  const localizedLesson = localizeLesson(practice.lesson, region, foods);

  return (
    <>
      <AppNavBar />
      <main className="flex flex-1 flex-col">
        <AppPageLayout>
          <LearnSectionHeader
            backHref={`/learn/${levelId}`}
            backLabel="Volver al nivel"
            eyebrow="Práctica"
            title={localizedLesson.title}
            description={level.name}
          />
          <SingleExercise
            exercise={localizedExercise}
            practiceStepId={stepId}
            returnHref={`/learn/${levelId}`}
          />
        </AppPageLayout>
      </main>
    </>
  );
}
