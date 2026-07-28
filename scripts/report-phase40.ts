import "dotenv/config";
import { db } from "../src/lib/db";
import {
  PHASE40_GENERATION_PREFIX,
  PHASE40_REVIEW_VERSION,
  phase40Plans,
} from "../src/services/phase40-config";

async function main() {
  const result = [];
  for (const plan of phase40Plans) {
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
        promptVersion: {
          startsWith: `${PHASE40_GENERATION_PREFIX}:${plan.slug}`,
        },
      },
      orderBy: { createdAt: "asc" },
    });
    const review = await db.finalReviewBatch.findUnique({
      where: {
        certificationId_promptVersion: {
          certificationId: certification.id,
          promptVersion: `${PHASE40_REVIEW_VERSION}:${plan.slug}`,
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
        outputTokens: batch.outputTokens,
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
          review?.items.filter((item) => item.decision === decision).length ??
            0,
        ]),
      ),
      reviewUsage: review
        ? {
            status: review.status,
            calls: review.apiCallCount,
            inputTokens: review.inputTokens,
            outputTokens: review.outputTokens,
            totalTokens: review.totalTokens,
            costMicrosUsd: review.estimatedCostMicrosUsd,
          }
        : null,
      questions: certification.categories
        .flatMap(({ questions }) => questions)
        .reduce(
          (counts, question) => {
            counts[question.status] = (counts[question.status] ?? 0) + 1;
            return counts;
          },
          {} as Record<string, number>,
        ),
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
  console.log(JSON.stringify(result, null, 2));
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "REPORT_FAILED");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
