import { describe, expect, it } from "vitest";
import {
  determineMastery,
  goalProgress,
  heatmapLevel,
  nextMasteryRound,
  streaks,
} from "@/lib/mastery";

describe("mastery learning helpers", () => {
  it("classifies answer history", () => {
    expect(determineMastery([])).toBe("UNLEARNED");
    expect(determineMastery([false])).toBe("REVIEW_REQUIRED");
    expect(determineMastery([false, true])).toBe("LEARNING");
    expect(determineMastery([false, true, true])).toBe("MASTERED");
  });
  it("classifies heatmap and goals", () => {
    expect(heatmapLevel(90, 2).label).toBe("データ不足");
    expect(heatmapLevel(60, 5).label).toBe("要復習");
    expect(goalProgress(10, 10).achieved).toBe(true);
  });
  it("calculates longest streak", () => {
    expect(streaks(["2026-07-01", "2026-07-02", "2026-07-04"]).longest).toBe(2);
  });
  it("carries only incorrect unique questions to the next round", () => {
    expect(
      nextMasteryRound([
        { questionId: "a", isCorrect: true },
        { questionId: "b", isCorrect: false },
        { questionId: "b", isCorrect: false },
      ]),
    ).toEqual(["b"]);
    expect(nextMasteryRound([{ questionId: "a", isCorrect: true }])).toEqual(
      [],
    );
  });
});
