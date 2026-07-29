import { describe, expect, it } from "vitest";
import { questionFeedbackSchema } from "@/schemas/question-feedback";

describe("questionFeedbackSchema", () => {
  it("accepts a supported reason", () => {
    expect(
      questionFeedbackSchema.safeParse({
        questionId: "q1",
        answerId: "a1",
        reason: "POSSIBLY_OUTDATED",
        comment: "確認してください",
      }).success,
    ).toBe(true);
  });
  it("rejects comments over 500 characters", () => {
    expect(
      questionFeedbackSchema.safeParse({
        questionId: "q1",
        answerId: "a1",
        reason: "OTHER",
        comment: "a".repeat(501),
      }).success,
    ).toBe(false);
  });
});
