import { describe, expect, it } from "vitest";
import {
  saveMockExamAnswerSchema,
  submitMockExamSchema,
} from "@/schemas/mock-exam";

describe("mock exam input", () => {
  it("accepts an unanswered autosave", () => {
    expect(
      saveMockExamAnswerSchema.parse({
        sessionQuestionId: "question",
        selectedChoiceIds: [],
        isMarked: true,
        version: 1,
      }),
    ).toMatchObject({ selectedChoiceIds: [], isMarked: true });
  });

  it("rejects invalid versions and excessive choices", () => {
    expect(() => submitMockExamSchema.parse({ version: 0 })).toThrow();
    expect(() =>
      saveMockExamAnswerSchema.parse({
        sessionQuestionId: "question",
        selectedChoiceIds: Array.from({ length: 9 }, (_, index) => `${index}`),
        isMarked: false,
        version: 1,
      }),
    ).toThrow();
  });
});
