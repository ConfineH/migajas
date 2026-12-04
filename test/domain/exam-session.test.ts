import { describe, it, expect } from "vitest";
import {
  buildExamSession,
  clearExamSession,
  getResumableExamSession,
  shuffleExerciseIds,
  upsertExamSession,
} from "@/lib/domain/exam-session";
import { getExamForLevel } from "@/lib/domain/lessons";

describe("exam-session", () => {
  const pool = ["a", "b", "c", "d", "e", "f", "g", "h"];
  // buildExamSession drops ids that are missing or retired. These two
  // cases need a real active bank; the letter pool only exercises the shuffle.
  const activePool = getExamForLevel("nivel-1")!.poolExerciseIds;

  it("draws unique exercises from pool", () => {
    const ids = shuffleExerciseIds(pool, 4, () => 0.1);
    expect(ids).toHaveLength(4);
    expect(new Set(ids).size).toBe(4);
  });

  it("rejects pool smaller than draw count", () => {
    expect(() => shuffleExerciseIds(["a", "b"], 4, () => 0.5)).toThrow(
      "POOL_TOO_SMALL",
    );
  });

  it("resumes in-progress session", () => {
    const session = buildExamSession("nivel-1", activePool, 4, () => 0.2, () => "t1");
    const sessions = upsertExamSession([], session);
    expect(getResumableExamSession(sessions, "nivel-1")?.exerciseIds).toEqual(
      session.exerciseIds,
    );
  });

  it("clears session after exam completes", () => {
    const session = buildExamSession("nivel-1", activePool, 4);
    const sessions = upsertExamSession([], session);
    expect(clearExamSession(sessions, "nivel-1")).toEqual([]);
  });
});
