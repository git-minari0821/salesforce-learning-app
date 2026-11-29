/**
 * Claude 移行後の試行生成（課金あり・オーナー承認後に実行）。
 *
 * 既存の Salesforce 資格で少量（既定4問）を「生成 → 一次レビュー → 最終レビュー」に通し、
 * 品質ゲートの通過状況と実費を表示する。生成した問題は DRAFT のまま残し、公開しない。
 *
 * 実行: npx tsx scripts/claude-trial.ts [certification-slug] [count]
 */
import "dotenv/config";
import { db } from "../src/lib/db";
import { getStageModel } from "../src/lib/ai/claude";
import {
  buildGenerationPlan,
  createGenerationBatch,
  runPhase20Batch,
} from "../src/services/phase20-service";
import {
  ensurePhase25Batches,
  runPhase25FinalReviews,
} from "../src/services/phase25-final-review-service";

const GENERATION_PREFIX = "claude-trial-v1";
const REVIEW_VERSION = "claude-trial-review-v1";

async function main() {
  const slug = process.argv[2] ?? "salesforce-certified-administrator";
  const count = Number(process.argv[3] ?? 4);
  if (!Number.isInteger(count) || count < 1 || count > 10)
    throw new Error("INVALID_COUNT");
  const certification = await db.certification.findUniqueOrThrow({
    where: { slug },
    include: {
      categories: {
        where: { isPublished: true },
        orderBy: { sortOrder: "asc" },
      },
    },
  });
  const categories = certification.categories.slice(0, 2);
  if (!categories.length) throw new Error("NO_CATEGORIES");
  const categoryCounts = categories.map(
    (category, index) =>
      [
        category.slug,
        Math.floor(count / categories.length) +
          (index < count % categories.length ? 1 : 0),
      ] as const,
  );
  const admin = await db.user.findFirstOrThrow({
    where: { role: "ADMIN", isActive: true },
    orderBy: { lastLoginAt: "desc" },
    select: { id: true },
  });
  const promptVersion = `${GENERATION_PREFIX}:${slug}`;
  const batch = await createGenerationBatch({
    adminId: admin.id,
    certificationSlug: slug,
    plans: buildGenerationPlan(categoryCounts, [["MEDIUM", count]]),
    promptVersion,
    maxApiCalls: 6,
    budgetMicrosUsd: 1_500_000,
  });
  await runPhase20Batch(batch.id);
  const reviewPromptVersion = `${REVIEW_VERSION}:${slug}`;
  await ensurePhase25Batches(admin.id, {
    sourcePromptPrefix: promptVersion,
    reviewPromptVersion,
    maxApiCalls: 3,
    budgetMicrosUsd: 800_000,
  });
  await runPhase25FinalReviews({
    sourcePromptPrefix: promptVersion,
    reviewPromptVersion,
    apiLimit: 3,
    budgetMicrosUsd: 800_000,
  });

  const [generation, review, questions] = await Promise.all([
    db.questionGenerationBatch.findUniqueOrThrow({
      where: { id: batch.id },
      include: {
        calls: {
          select: {
            callType: true,
            model: true,
            inputTokens: true,
            outputTokens: true,
            reasoningTokens: true,
            estimatedCostMicrosUsd: true,
            succeeded: true,
          },
        },
      },
    }),
    db.finalReviewBatch.findFirst({
      where: {
        certificationId: certification.id,
        promptVersion: reviewPromptVersion,
      },
      include: {
        calls: {
          select: {
            model: true,
            inputTokens: true,
            outputTokens: true,
            reasoningTokens: true,
            estimatedCostMicrosUsd: true,
          },
        },
      },
    }),
    db.question.findMany({
      where: { generationBatchId: batch.id },
      select: {
        id: true,
        questionText: true,
        aiQualityReviewStatus: true,
        qualityScore: true,
        finalReview: { select: { decision: true } },
      },
    }),
  ]);
  const costUsd =
    (generation.calls.reduce(
      (total, call) => total + call.estimatedCostMicrosUsd,
      0,
    ) +
      (review?.calls.reduce(
        (total, call) => total + call.estimatedCostMicrosUsd,
        0,
      ) ?? 0)) /
    1_000_000;
  console.log(
    JSON.stringify(
      {
        slug,
        models: {
          generation: getStageModel("generation"),
          firstReview: getStageModel("firstReview"),
          finalReview: getStageModel("finalReview"),
        },
        planned: count,
        firstReviewPassed: generation.acceptedCount,
        generationCalls: generation.calls,
        finalReviewCalls: review?.calls ?? [],
        questions: questions.map((question) => ({
          id: question.id,
          text: question.questionText.slice(0, 80),
          firstReview: question.aiQualityReviewStatus,
          score: question.qualityScore,
          finalDecision: question.finalReview?.decision ?? null,
        })),
        costUsd,
      },
      null,
      2,
    ),
  );
}

main()
  .catch((error) => {
    console.error(
      error instanceof Error ? error.message : "CLAUDE_TRIAL_FAILED",
    );
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
