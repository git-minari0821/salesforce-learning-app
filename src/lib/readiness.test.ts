import { describe, expect, it } from "vitest";
import { calculateReadiness } from "@/lib/readiness";

describe("calculateReadiness", () => {
  it("is deterministic and reports low confidence for small samples", () => {
    const input = {
      accuracy: 70,
      weightedCategoryAccuracy: 68,
      coverage: 40,
      latestMockScore: 65,
      weakCategoryRatio: 0.25,
      daysSinceStudy: 2,
      answerCount: 8,
    };
    expect(calculateReadiness(input)).toEqual(calculateReadiness(input));
    expect(calculateReadiness(input).confidence).toBe("LOW");
  });
});
