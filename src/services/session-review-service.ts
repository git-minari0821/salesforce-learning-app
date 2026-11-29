import { z } from "zod";
import type { FinalReviewDecision } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { AUTHORED_PREFIX } from "@/services/authored-import-service";

/**
 * セッション完結方式（2026-11-29 オーナー決定）のレビュー記録。
 *
 * 執筆とは別のコンテキスト（サブエージェント／別セッション）の誤り探し専任レビュー役が出した
 * 判定を、API の最終レビューと同じテーブル（FinalReviewBatch / FinalReviewItem）に記録する。
 * これにより、公開スクリプトの条件（最終レビュー ACCEPTED 系かつ品質スコア87以上）をそのまま使える。
 * API を使わないため、呼び出し回数・費用は 0 で記録する。
 */

export const SESSION_REVIEW_VERSION = "session-review-v1";
export const SESSION_REVIEWER_PREFIX = "claude-code-session-reviewer";

const reviewSchema = z.object({
  questionId: z.string().min(1),
  decision: z.enum([
    "ACCEPTED",
    "ACCEPTED_WITH_NOTES",
    "NEEDS_REVISION",
    "EXCLUDED",
  ]),
  score: z.number().int().min(0).max(100),
  reasons: z.array(z.string().min(1)).min(1).max(8),
});

export const sessionReviewFileSchema = z.object({
  certificationSlug: z.string().min(1),
  /** レビュー役のモデル（例: "claude-opus-5-5"）。執筆と別コンテキストであることを記録する。 */
  reviewerModel: z.string().min(1),
  reviews: z.array(reviewSchema).min(1),
});

export type SessionReviewFile = z.infer<typeof sessionReviewFileSchema>;

/** レビュー役へ渡す下書き（執筆の経緯は含めない）。 */
export async function exportDraftsForReview(certificationSlug: string) {
  const questions = await db.question.findMany({
    where: {
      certification: { slug: certificationSlug },
      status: "DRAFT",
      deletedAt: null,
      generationPromptVersion: {
        startsWith: `${AUTHORED_PREFIX}:${certificationSlug}:`,
      },
      finalReview: null,
    },
    orderBy: [{ generationPromptVersion: "asc" }, { id: "asc" }],
    select: {
      id: true,
      questionText: true,
      questionType: true,
      correctChoiceCount: true,
      difficulty: true,
      explanation: true,
      sourceUrl: true,
      category: { select: { slug: true, name: true } },
      choices: {
        orderBy: { sortOrder: "asc" },
        select: { choiceText: true, isCorrect: true, explanation: true },
      },
    },
  });
  return questions.map(({ category, ...question }) => ({
    questionId: question.id,
    category: category.name,
    categorySlug: category.slug,
    ...question,
    id: undefined,
  }));
}

export async function recordSessionReview(
  file: SessionReviewFile,
  adminId: string,
) {
  const certification = await db.certification.findUniqueOrThrow({
    where: { slug: file.certificationSlug },
    select: { id: true },
  });
  const ids = file.reviews.map(({ questionId }) => questionId);
  if (new Set(ids).size !== ids.length)
    throw new Error("DUPLICATE_QUESTION_ID");
  const questions = await db.question.findMany({
    where: { id: { in: ids } },
    select: {
      id: true,
      certificationId: true,
      status: true,
      deletedAt: true,
      generationPromptVersion: true,
      finalReview: { select: { id: true } },
    },
  });
  for (const id of ids) {
    const question = questions.find((item) => item.id === id);
    if (
      !question ||
      question.certificationId !== certification.id ||
      question.status !== "DRAFT" ||
      question.deletedAt ||
      !question.generationPromptVersion?.startsWith(
        `${AUTHORED_PREFIX}:${file.certificationSlug}:`,
      )
    )
      throw new Error(`INVALID_QUESTION:${id}`);
    if (question.finalReview) throw new Error(`ALREADY_REVIEWED:${id}`);
  }

  const promptVersion = `${SESSION_REVIEW_VERSION}:${file.certificationSlug}`;
  const now = new Date();
  return db.$transaction(async (tx) => {
    const batch = await tx.finalReviewBatch.upsert({
      where: {
        certificationId_promptVersion: {
          certificationId: certification.id,
          promptVersion,
        },
      },
      create: {
        certificationId: certification.id,
        createdById: adminId,
        targetCount: ids.length,
        completedCount: ids.length,
        maxApiCalls: 0,
        budgetMicrosUsd: 0,
        model: `${SESSION_REVIEWER_PREFIX}:${file.reviewerModel}`,
        promptVersion,
        status: "COMPLETED",
        startedAt: now,
        completedAt: now,
      },
      update: {
        targetCount: { increment: ids.length },
        completedCount: { increment: ids.length },
        completedAt: now,
      },
    });
    const unitNumber =
      (await tx.finalReviewItem.count({ where: { batchId: batch.id } })) + 1;
    for (const review of file.reviews) {
      await tx.finalReviewItem.create({
        data: {
          batchId: batch.id,
          questionId: review.questionId,
          unitNumber,
          decision: review.decision as FinalReviewDecision,
          score: review.score,
          reasons: review.reasons,
          reviewedAt: now,
        },
      });
      await tx.question.update({
        where: { id: review.questionId },
        data: { qualityScore: review.score },
      });
    }
    const decisions = file.reviews.reduce<Record<string, number>>(
      (acc, { decision }) => ({ ...acc, [decision]: (acc[decision] ?? 0) + 1 }),
      {},
    );
    return { promptVersion, recorded: ids.length, decisions };
  });
}
