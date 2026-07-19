import { describe, expect, it } from "vitest";
import { questionInputSchema } from "@/schemas/admin";
const base = {
  certificationId: "cert",
  categoryId: "cat",
  questionText: "Question",
  questionType: "SINGLE",
  correctChoiceCount: 1,
  difficulty: "MEDIUM",
  explanation: "Explanation",
  sourceUrl: "",
  sourceNote: "Source",
  verifiedAt: "",
  status: "DRAFT",
  tags: [],
  choices: [
    { choiceText: "A", isCorrect: true, explanation: "", sortOrder: 1 },
    { choiceText: "B", isCorrect: false, explanation: "", sortOrder: 2 },
  ],
};
describe("admin question validation", () => {
  it("accepts a valid draft", () =>
    expect(questionInputSchema.safeParse(base).success).toBe(true));
  it("rejects multiple correct choices for SINGLE", () =>
    expect(
      questionInputSchema.safeParse({
        ...base,
        correctChoiceCount: 2,
        choices: base.choices.map((x) => ({ ...x, isCorrect: true })),
      }).success,
    ).toBe(false));
  it("rejects MULTIPLE with partial correct setup", () =>
    expect(
      questionInputSchema.safeParse({ ...base, questionType: "MULTIPLE" })
        .success,
    ).toBe(false));
  it("requires explanation and source before publishing", () =>
    expect(
      questionInputSchema.safeParse({
        ...base,
        status: "PUBLISHED",
        explanation: "",
        sourceNote: "",
      }).success,
    ).toBe(false));
});
