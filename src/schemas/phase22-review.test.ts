import { describe, expect, it } from "vitest";
import {
  phase22PublishSchema,
  phase22ReviewDecisionSchema,
} from "@/schemas/phase22-review";
import {
  phase22CandidateIds,
  phase22KnownExcludedIds,
  phase22KnownNeedsRevisionIds,
} from "@/data/phase22-review-candidates";

describe("Phase22 review validation", () => {
  it("keeps an explicit unique 60-question candidate allowlist", () => {
    expect(phase22CandidateIds).toHaveLength(60);
    expect(new Set(phase22CandidateIds).size).toBe(60);
    const candidates = new Set<string>(phase22CandidateIds);
    expect(
      [...phase22KnownExcludedIds, ...phase22KnownNeedsRevisionIds].some((id) =>
        candidates.has(id),
      ),
    ).toBe(false);
  });

  it("accepts review decisions with optimistic-lock versions", () => {
    expect(
      phase22ReviewDecisionSchema.parse({
        questionId: "question",
        version: 1,
        decision: "ACCEPTED",
        note: "reviewed",
      }),
    ).toMatchObject({ decision: "ACCEPTED", version: 1 });
  });

  it("rejects duplicate publish IDs", () => {
    expect(
      phase22PublishSchema.safeParse({
        items: [
          { questionId: "same", version: 1 },
          { questionId: "same", version: 1 },
        ],
      }).success,
    ).toBe(false);
  });
});
