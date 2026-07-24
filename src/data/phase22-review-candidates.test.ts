import { describe, expect, it } from "vitest";
import {
  phase22CandidateIds,
  phase22KnownExcludedIds,
  phase22KnownNeedsRevisionIds,
  phase22KnownOnHoldIds,
} from "@/data/phase22-review-candidates";

describe("Phase22.5 review classification", () => {
  it("partitions all 97 Phase20 questions without duplicate IDs", () => {
    const allIds = [
      ...phase22CandidateIds,
      ...phase22KnownNeedsRevisionIds,
      ...phase22KnownOnHoldIds,
      ...phase22KnownExcludedIds,
    ];

    expect(phase22CandidateIds).toHaveLength(60);
    expect(phase22KnownNeedsRevisionIds).toHaveLength(6);
    expect(phase22KnownOnHoldIds).toHaveLength(27);
    expect(phase22KnownExcludedIds).toHaveLength(4);
    expect(new Set(allIds)).toHaveLength(97);
  });
});
