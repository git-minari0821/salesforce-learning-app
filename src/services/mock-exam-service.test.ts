import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ db: {} }));

import {
  allocateCategoryCounts,
  scoreMockExam,
  selectMockExamQuestions,
} from "@/services/mock-exam-service";

describe("mock exam selection", () => {
  it("uses largest remainders for category weights", () => {
    const counts = allocateCategoryCounts(
      [
        { id: "fundamentals", weight: 23 },
        { id: "ui", weight: 17 },
        { id: "data", weight: 22 },
        { id: "logic", weight: 28 },
        { id: "deployment", weight: 10 },
      ],
      10,
    );
    expect([...counts.values()].reduce((sum, count) => sum + count, 0)).toBe(
      10,
    );
    expect(counts.get("logic")).toBe(3);
    expect(counts.get("deployment")).toBe(1);
  });

  it("fills a category shortage without duplicate questions", () => {
    const result = selectMockExamQuestions(
      [
        {
          id: "a",
          weight: 80,
          questions: [{ id: "a1", weight: 1 }],
        },
        {
          id: "b",
          weight: 20,
          questions: [
            { id: "b1", weight: 1 },
            { id: "b2", weight: 1 },
            { id: "b3", weight: 1 },
          ],
        },
      ],
      3,
      () => 0,
    );
    expect(result).toHaveLength(3);
    expect(new Set(result).size).toBe(3);
    expect(result).toContain("a1");
  });
});

describe("mock exam scoring", () => {
  it("scores SINGLE and exact MULTIPLE sets without partial credit", () => {
    const result = scoreMockExam([
      { correctChoiceIds: ["a"], selectedChoiceIds: ["a"] },
      { correctChoiceIds: ["b", "c"], selectedChoiceIds: ["b"] },
      { correctChoiceIds: ["d", "e"], selectedChoiceIds: ["e", "d"] },
      { correctChoiceIds: ["f"], selectedChoiceIds: [] },
    ]);
    expect(result.results).toEqual([true, false, true, false]);
    expect(result.correctCount).toBe(2);
    expect(result.unansweredCount).toBe(1);
    expect(result.score).toBe(50);
  });
});
