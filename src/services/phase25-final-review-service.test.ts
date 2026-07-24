import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ db: {} }));

import { applyCodePolicy } from "@/services/phase25-final-review-service";

const dimensions = {
  scopeFit: true,
  factualAccuracy: true,
  uniqueAnswer: true,
  answerCountConsistency: true,
  naturalJapanese: true,
  plausibleDistractors: true,
  overallExplanationAccuracy: true,
  choiceExplanationAccuracy: true,
  categoryFit: true,
  difficultyFit: true,
  duplicateAcceptable: true,
  currentTerminology: true,
};

describe("Phase25 final review policy", () => {
  it("keeps a sound AI-reviewed question accepted", () => {
    expect(
      applyCodePolicy(
        {
          questionId: "q1",
          decision: "ACCEPTED",
          score: 95,
          reasons: [],
          dimensions,
        },
        [],
        0.2,
      ).decision,
    ).toBe("ACCEPTED");
  });

  it("requires revision when hard code validation fails", () => {
    expect(
      applyCodePolicy(
        {
          questionId: "q1",
          decision: "ACCEPTED",
          score: 95,
          reasons: [],
          dimensions,
        },
        ["CORRECT_COUNT_INVALID"],
        0.2,
      ).decision,
    ).toBe("NEEDS_REVISION");
  });

  it("excludes a near duplicate even when AI accepted it", () => {
    expect(
      applyCodePolicy(
        {
          questionId: "q1",
          decision: "ACCEPTED",
          score: 95,
          reasons: [],
          dimensions,
        },
        [],
        0.8,
      ).decision,
    ).toBe("EXCLUDED");
  });
});
