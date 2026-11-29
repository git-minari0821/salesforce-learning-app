import { describe, expect, it } from "vitest";
import {
  describeHistoryCount,
  historyAnswerWhere,
  incorrectQuestionWhere,
  reviewableQuestionWhere,
} from "@/lib/review-scope";

describe("review and history share one question scope", () => {
  it("limits the review page to published, non-deleted questions of visible certifications", () => {
    expect(incorrectQuestionWhere("u1")).toEqual({
      status: "PUBLISHED",
      deletedAt: null,
      certification: {
        isPublished: true,
        isVisible: true,
        vendor: { isVisible: true },
      },
      answers: { some: { userId: "u1", isCorrect: false } },
    });
  });

  it("applies the same scope to history answers", () => {
    const where = historyAnswerWhere(
      "u1",
      {
        period: "all",
        certificationId: "c1",
        categoryId: "",
        result: "incorrect",
      },
      new Date("2026-11-30T00:00:00Z"),
    );
    expect(where).toEqual({
      userId: "u1",
      isCorrect: false,
      answeredAt: undefined,
      question: {
        ...reviewableQuestionWhere,
        certificationId: "c1",
        categoryId: undefined,
      },
    });
  });

  it("keeps the period filter for history", () => {
    const where = historyAnswerWhere(
      "u1",
      { period: "30", certificationId: "", categoryId: "", result: "all" },
      new Date("2026-11-30T00:00:00Z"),
    );
    expect(where.isCorrect).toBeUndefined();
    expect(where.answeredAt).toEqual({ gte: expect.any(Date) });
  });
});

describe("history count label", () => {
  it("shows attempts and distinct questions, and relates them to the review page", () => {
    // 本番で確認した食い違い: 同じ問題を2回間違え、30日より前の回答だった
    expect(
      describeHistoryCount({
        answerCount: 0,
        questionCount: 0,
        result: "incorrect",
        period: "30",
        reviewQuestionCount: 1,
      }),
    ).toEqual({
      label: "不正解 0回答（0問）",
      reviewNote:
        "復習ページの「間違えた問題」は全期間・問題単位で1問です。期間を「全期間」にすると問題数が一致します。",
    });
    expect(
      describeHistoryCount({
        answerCount: 2,
        questionCount: 1,
        result: "incorrect",
        period: "all",
        reviewQuestionCount: 1,
      }),
    ).toEqual({
      label: "不正解 2回答（1問）",
      reviewNote: "復習ページの「間違えた問題」は全期間・問題単位で1問です。",
    });
  });

  it("does not add the review note when not filtering by incorrect answers", () => {
    expect(
      describeHistoryCount({
        answerCount: 5,
        questionCount: 3,
        result: "all",
        period: "30",
        reviewQuestionCount: 0,
      }),
    ).toEqual({ label: "5回答（3問）", reviewNote: null });
  });
});
