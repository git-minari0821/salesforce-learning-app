import { describe, expect, it } from "vitest";
import {
  aggregateCategories,
  findWeakCategories,
  summarizeAnswers,
} from "@/lib/statistics";

const category = (id: string, name: string) => ({
  id,
  name,
  certification: { id: "cert", name: "Certification" },
});
const answer = (
  isCorrect: boolean,
  categoryId = "a",
  date = "2026-01-10T01:00:00Z",
) => ({
  isCorrect,
  answeredAt: new Date(date),
  question: { category: category(categoryId, `Category ${categoryId}`) },
});

describe("statistics", () => {
  it("avoids division by zero for empty history", () =>
    expect(summarizeAnswers([], new Date("2026-01-10T01:00:00Z"))).toEqual({
      totalAnswers: 0,
      correctAnswers: 0,
      accuracyRate: 0,
      studyDays: 0,
      currentStreak: 0,
      answersLast7Days: 0,
    }));
  it("calculates totals and category accuracy", () => {
    const answers = [answer(true), answer(false), answer(true, "b")];
    expect(
      summarizeAnswers(answers, new Date("2026-01-10T01:00:00Z")).accuracyRate,
    ).toBe(67);
    expect(
      aggregateCategories(answers).find(({ categoryId }) => categoryId === "a")
        ?.accuracyRate,
    ).toBe(50);
  });
  it("selects up to three weak categories with five answers", () => {
    const answers = ["a", "b", "c", "d"].flatMap((id, index) =>
      Array.from({ length: 5 }, (_, answerIndex) =>
        answer(answerIndex < index, id),
      ),
    );
    expect(
      findWeakCategories(answers).map(({ categoryId }) => categoryId),
    ).toEqual(["a", "b", "c"]);
  });
});
