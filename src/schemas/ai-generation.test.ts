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
  it("rejects duplicate choices and large choice-length bias", () => {
    const duplicate = {
      ...base,
      choices: base.choices.map((choice, index) => ({
        ...choice,
        choiceText: index < 2 ? "同じ選択肢" : choice.choiceText,
      })),
    };
    expect(validateGeneratedQuestion(duplicate, context).success).toBe(false);

    const biased = {
      ...base,
      choices: base.choices.map((choice, index) => ({
        ...choice,
        choiceText:
          index === 0
            ? "正解だけが不自然に長く具体的な説明を含む選択肢になっています"
            : `短${index}`,
      })),
    };
    expect(validateGeneratedQuestion(biased, context).success).toBe(false);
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
