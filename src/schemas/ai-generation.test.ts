import { describe, expect, it } from "vitest";
import {
  AI_SOURCE_NOTE,
  aiGenerateRequestSchema,
  validateGeneratedQuestion,
} from "@/schemas/ai-generation";

const base = {
  questionText: "共有ルールを適用する適切な方法はどれですか。",
  questionType: "SINGLE" as const,
  correctChoiceCount: 1,
  difficulty: "MEDIUM" as const,
  explanation: "要件に応じて共有ルールを設定します。",
  tags: ["共有"],
  choices: Array.from({ length: 4 }, (_, index) => ({
    choiceText: `選択肢${index + 1}`,
    isCorrect: index === 0,
    explanation: `解説${index + 1}`,
    sortOrder: index + 1,
  })),
};
const context = { certificationId: "cert", categoryId: "category" };

describe("AI question validation", () => {
  it("accepts a valid draft and applies the fixed source note", () => {
    const result = validateGeneratedQuestion(base, context);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.status).toBe("DRAFT");
      expect(result.data.sourceNote).toBe(AI_SOURCE_NOTE);
    }
  });
  it("rejects an invalid SINGLE answer count", () => {
    expect(
      validateGeneratedQuestion(
        {
          ...base,
          correctChoiceCount: 2,
          choices: base.choices.map((choice, index) => ({
            ...choice,
            isCorrect: index < 2,
          })),
        },
        context,
      ).success,
    ).toBe(false);
  });
  it("rejects a MULTIPLE question with fewer than two correct choices", () => {
    expect(
      validateGeneratedQuestion({ ...base, questionType: "MULTIPLE" }, context)
        .success,
    ).toBe(false);
  });
  it("validates rows independently", () => {
    const results = [base, { ...base, explanation: "" }].map((item) =>
      validateGeneratedQuestion(item, context),
    );
    expect(results.map((item) => item.success)).toEqual([true, false]);
  });
  it("rejects zero generation count and instructions over 1000 characters", () => {
    expect(
      aiGenerateRequestSchema.safeParse({
        ...context,
        difficulty: "MEDIUM",
        questionType: "MIXED",
        count: 0,
        additionalInstructions: "x".repeat(1001),
      }).success,
    ).toBe(false);
  });
});
