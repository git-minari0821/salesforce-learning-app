import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ db: {} }));
import { createPracticeSessionSchema } from "@/schemas/practice";
import { fisherYatesShuffle } from "@/lib/shuffle";
import {
  PracticeServiceError,
  selectPracticeQuestions,
} from "@/services/practice-service";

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

  it.each([20, 30, 50])("selects exactly %i questions", (count) => {
    const source = Array.from({ length: 60 }, (_, index) => index + 1);
    const result = selectPracticeQuestions(source, count, "SEQUENTIAL");
    expect(result).toHaveLength(count);
    expect(new Set(result).size).toBe(count);
  });

  it("does not silently create a partial session", () => {
    try {
      selectPracticeQuestions(Array.from({ length: 10 }), 20, "SEQUENTIAL");
      throw new Error("expected selection to fail");
    } catch (error) {
      expect(error).toBeInstanceOf(PracticeServiceError);
      expect(error).toMatchObject({
        code: "NO_QUESTIONS_AVAILABLE",
        details: { requested: 20, available: 10 },
      });
    }
  });
});
