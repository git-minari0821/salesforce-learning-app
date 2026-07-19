import { describe, expect, it } from "vitest";
import { createPracticeSessionSchema } from "@/schemas/practice";
import { fisherYatesShuffle } from "@/lib/shuffle";

describe("practice session", () => {
  it("accepts Phase 2 default conditions", () => {
    expect(
      createPracticeSessionSchema.parse({
        certificationId: "cert",
        categoryIds: [],
        target: "ALL",
        order: "RANDOM",
        count: 10,
      }),
    ).toEqual({
      certificationId: "cert",
      categoryIds: [],
      target: "ALL",
      order: "RANDOM",
      count: 10,
    });
  });
  it("rejects an out-of-range count", () => {
    expect(() =>
      createPracticeSessionSchema.parse({
        certificationId: "cert",
        categoryIds: [],
        target: "ALL",
        order: "RANDOM",
        count: 101,
      }),
    ).toThrow();
  });
  it("shuffles without mutating or losing values", () => {
    const source = [1, 2, 3, 4];
    const result = fisherYatesShuffle(source, () => 0);
    expect(source).toEqual([1, 2, 3, 4]);
    expect(result).toEqual([2, 3, 4, 1]);
  });
});
