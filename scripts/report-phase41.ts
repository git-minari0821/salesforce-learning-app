import "dotenv/config";
import { db } from "../src/lib/db";
import {
  PHASE41_GENERATION_PREFIX,
  PHASE41_REVIEW_VERSION,
  phase41Plans,
} from "../src/services/phase41-config";
import { phase41Usage } from "../src/services/phase41-service";

async function main() {
const result = [];
for (const plan of phase41Plans) {
  const certification = await db.certification.findUniqueOrThrow({
    where: { slug: plan.slug },
    include: {
      categories: {
        orderBy: { sortOrder: "asc" },
        include: {
          questions: {
            where: { deletedAt: null },
            select: {
              status: true,
              difficulty: true,
              isMockExamEligible: true,
            },
          },
        },
      },
    },
  });
  const batches = await db.questionGenerationBatch.findMany({
    where: {
      certificationId: certification.id,
      promptVersion: { startsWith: `${PHASE41_GENERATION_PREFIX}:${plan.slug}` },
    },
    orderBy: { createdAt: "asc" },
  });
  const review = await db.finalReviewBatch.findUnique({
    where: {
      certificationId_promptVersion: {
        certificationId: certification.id,
        promptVersion: `${PHASE41_REVIEW_VERSION}:${plan.slug}`,
      },
    },
    include: { items: true },
  });
  result.push({
    slug: plan.slug,
    status: certification.availabilityStatus,
    batches: batches.map((batch) => ({
      status: batch.status,
      accepted: batch.acceptedCount,
      rejected: batch.rejectedCount,
      calls: batch.apiCallCount,
      inputTokens: batch.inputTokens,
      cachedInputTokens: batch.cachedInputTokens,
      outputTokens: batch.outputTokens,
      reasoningTokens: batch.reasoningTokens,
      totalTokens: batch.totalTokens,
      costMicrosUsd: batch.estimatedCostMicrosUsd,
      lastError: batch.lastErrorCode,
    })),
    decisions: Object.fromEntries(
      [
        "ACCEPTED",
        "ACCEPTED_WITH_NOTES",
        "NEEDS_REVISION",
        "ON_HOLD",
        "EXCLUDED",
      ].map((decision) => [
        decision,
        review?.items.filter((item) => item.decision === decision).length ?? 0,
      ]),
    ),
    reviewUsage: review
      ? {
          status: review.status,
          calls: review.apiCallCount,
          inputTokens: review.inputTokens,
          cachedInputTokens: review.cachedInputTokens,
          outputTokens: review.outputTokens,
          reasoningTokens: review.reasoningTokens,
          totalTokens: review.totalTokens,
          costMicrosUsd: review.estimatedCostMicrosUsd,
        }
      : null,
    publishedCategories: Object.fromEntries(
      certification.categories.map(({ slug, questions }) => [
        slug,
        questions.filter(({ status }) => status === "PUBLISHED").length,
      ]),
    ),
    publishedDifficulties: Object.fromEntries(
      ["EASY", "MEDIUM", "HARD"].map((difficulty) => [
        difficulty,
        certification.categories
          .flatMap(({ questions }) => questions)
          .filter(
            (question) =>
              question.status === "PUBLISHED" &&
              question.difficulty === difficulty,
          ).length,
      ]),
    ),
  });
}
console.log(JSON.stringify({ credentials: result, usage: await phase41Usage() }));
}
main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "PHASE41_REPORT_FAILED");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
