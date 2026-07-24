import "dotenv/config";
import { db } from "../src/lib/db";
import { PHASE23_PROMPT_VERSION } from "../src/services/phase23-service";

type ReviewPayload = {
  reasons?: string[];
  passed?: boolean;
  qualityScore?: number;
}[];

async function main() {
  const batches = await db.questionGenerationBatch.findMany({
    where: { promptVersion: { startsWith: PHASE23_PROMPT_VERSION } },
    include: {
      certification: {
        select: {
          name: true,
          slug: true,
          mockExamEnabled: true,
          examQuestionCount: true,
          examDurationMinutes: true,
          passingScorePercent: true,
          _count: {
            select: {
              questions: {
                where: { status: "PUBLISHED", deletedAt: null },
              },
            },
          },
          categories: {
            select: {
              slug: true,
              _count: {
                select: {
                  questions: {
                    where: { status: "PUBLISHED", deletedAt: null },
                  },
                },
              },
            },
          },
        },
      },
      units: { select: { reviewPayload: true } },
      questions: {
        select: {
          status: true,
          verifiedAt: true,
          reviewedAt: true,
          isMockExamEligible: true,
          manualReviewStatus: true,
          qualityScore: true,
          difficulty: true,
          category: { select: { name: true, slug: true } },
        },
      },
    },
    orderBy: { createdAt: "asc" },
  });
  const report = batches.map((batch) => {
    const reasonCounts = new Map<string, number>();
    for (const unit of batch.units)
      for (const review of (unit.reviewPayload ?? []) as ReviewPayload)
        if (!review.passed)
          for (const reason of review.reasons ?? []) {
            const code = reason.split(/[:：]/, 1)[0].trim();
            reasonCounts.set(code, (reasonCounts.get(code) ?? 0) + 1);
          }
    const countBy = (key: "category" | "difficulty") =>
      Object.fromEntries(
        batch.questions.reduce<Map<string, number>>((counts, question) => {
          const value =
            key === "category" ? question.category.slug : question.difficulty;
          counts.set(value, (counts.get(value) ?? 0) + 1);
          return counts;
        }, new Map()),
      );
    return {
      certification: batch.certification.slug,
      currentPublished: batch.certification._count.questions,
      projectedPublished:
        batch.certification._count.questions + batch.acceptedCount,
      mockExamSettings: {
        enabled: batch.certification.mockExamEnabled,
        questionCount: batch.certification.examQuestionCount,
        durationMinutes: batch.certification.examDurationMinutes,
        passingScorePercent: batch.certification.passingScorePercent,
      },
      status: batch.status,
      target: batch.targetCount,
      generated: batch.acceptedCount + batch.rejectedCount,
      acceptedDrafts: batch.acceptedCount,
      draftStored: batch.questions.filter(
        (question) => question.status === "DRAFT",
      ).length,
      publishedStored: batch.questions.filter(
        (question) => question.status === "PUBLISHED",
      ).length,
      verifiedStored: batch.questions.filter(
        (question) => question.verifiedAt !== null,
      ).length,
      mockEligibleStored: batch.questions.filter(
        (question) => question.isMockExamEligible,
      ).length,
      pendingManualReview: batch.questions.filter(
        (question) => question.manualReviewStatus === "PENDING",
      ).length,
      qualityScore: {
        minimum: Math.min(
          ...batch.questions.map((question) => question.qualityScore ?? 0),
        ),
        average: Number(
          (
            batch.questions.reduce(
              (sum, question) => sum + (question.qualityScore ?? 0),
              0,
            ) / Math.max(1, batch.questions.length)
          ).toFixed(2),
        ),
      },
      rejected: batch.rejectedCount,
      duplicates: batch.duplicateCount,
      supplements: batch.supplementCount,
      categoryCounts: countBy("category"),
      projectedCategoryCounts: Object.fromEntries(
        batch.certification.categories.map((category) => [
          category.slug,
          category._count.questions +
            batch.questions.filter(
              (question) => question.category.slug === category.slug,
            ).length,
        ]),
      ),
      difficultyCounts: countBy("difficulty"),
      apiCalls: batch.apiCallCount,
      inputTokens: batch.inputTokens,
      outputTokens: batch.outputTokens,
      totalTokens: batch.totalTokens,
      estimatedCostUsd: batch.estimatedCostMicrosUsd / 1_000_000,
      rejectionReasons: Object.fromEntries(
        [...reasonCounts].sort((a, b) => b[1] - a[1]),
      ),
    };
  });
  console.log(JSON.stringify(report, null, 2));
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "UNKNOWN_ERROR");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
