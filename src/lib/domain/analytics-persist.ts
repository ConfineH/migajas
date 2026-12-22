import type { LearningEvent } from "@/lib/domain/analytics";

export function buildLearningEventRecord<T extends LearningEvent>(
  event: T,
  userId: string,
): { user_id: string; event_type: T["type"]; payload: T } {
  return {
    user_id: userId,
    event_type: event.type,
    payload: event,
  };
}
