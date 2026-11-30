import type { Prisma } from "@/generated/prisma/client";
import { jstStartOfDay } from "@/lib/jst-date";
import type { HistoryFilters } from "@/schemas/history";

/**
 * 復習ページ・学習履歴で共通に使う「いま学習できる問題」の範囲。
 * 公開中・論理削除されていない問題で、資格とベンダーが公開・表示中のもの。
 *
 * 以前は復習ページだけがこの条件で絞り、学習履歴は削除済み・非公開資格の回答も
 * 数えていたため、「間違えた問題」の件数が食い違う原因になっていた。
 * 回答履歴そのものは消さず、表示・集計の範囲だけを揃える。
 */
export const reviewableQuestionWhere = {
  status: "PUBLISHED",
  deletedAt: null,
  certification: {
    isPublished: true,
    isVisible: true,
    vendor: { isVisible: true },
  },
} satisfies Prisma.QuestionWhereInput;

/** 復習ページの対象: 一度でも不正解になった、学習できる問題（全期間・問題単位） */
export function incorrectQuestionWhere(
  userId: string,
): Prisma.QuestionWhereInput {
  return {
    ...reviewableQuestionWhere,
    answers: { some: { userId, isCorrect: false } },
  };
}

/** 学習履歴の対象: 学習できる問題への回答（回答単位） */
export function historyAnswerWhere(
  userId: string,
  filters: Pick<
    HistoryFilters,
    "period" | "certificationId" | "categoryId" | "result"
  >,
  now = new Date(),
): Prisma.AnswerWhereInput {
  return {
    userId,
    isCorrect:
      filters.result === "all" ? undefined : filters.result === "correct",
    answeredAt:
      filters.period === "all"
        ? undefined
        : { gte: jstStartOfDay(now, Number(filters.period) - 1) },
    question: {
      ...reviewableQuestionWhere,
      certificationId: filters.certificationId || undefined,
      categoryId: filters.categoryId || undefined,
    },
  };
}

/**
 * 学習履歴の件数表示。回答単位の件数と問題単位の件数を併記し、
 * 不正解で絞ったときは復習ページ（全期間・問題単位）の件数との関係を説明する。
 */
export function describeHistoryCount({
  answerCount,
  questionCount,
  result,
  period,
  reviewQuestionCount,
}: {
  answerCount: number;
  questionCount: number;
  result: HistoryFilters["result"];
  period: HistoryFilters["period"];
  reviewQuestionCount: number;
}) {
  const label =
    result === "incorrect"
      ? `不正解 ${answerCount}回答（${questionCount}問）`
      : `${answerCount}回答（${questionCount}問）`;
  const reviewNote =
    result === "incorrect"
      ? `復習ページの「間違えた問題」は全期間・問題単位で${reviewQuestionCount}問です。${
          period === "all" ? "" : "期間を「全期間」にすると問題数が一致します。"
        }`
      : null;
  return { label, reviewNote };
}
