import "dotenv/config";
import { db } from "../src/lib/db";
import {
  PHASE37_GENERATION_PREFIX,
  PHASE37_REVIEW_VERSION,
  phase37Plans,
} from "../src/services/phase37-config";

async function main() {
  const rows = [];
  for (const plan of phase37Plans) {
    const certification = await db.certification.findUniqueOrThrow({
      where: { slug: plan.slug },
      select: {
        id: true,
        name: true,
        availabilityStatus: true,
        mockExamEnabled: true,
        examQuestionCount: true,
        examDurationMinutes: true,
        passingScorePercent: true,
        categories: {
          orderBy: { sortOrder: "asc" },
          select: {
            slug: true,
            questions: {
              where: { status: "PUBLISHED", deletedAt: null },
              select: { difficulty: true, isMockExamEligible: true },
            },
          },
        },
      },
    });
    const batches = await db.questionGenerationBatch.findMany({
      where: {
        certificationId: certification.id,
        promptVersion: {
          startsWith: `${PHASE37_GENERATION_PREFIX}:${plan.slug}`,
        },
      },
    });
    const review = await db.finalReviewBatch.findUnique({
      where: {
        certificationId_promptVersion: {
          certificationId: certification.id,
          promptVersion: `${PHASE37_REVIEW_VERSION}:${plan.slug}`,
        },
      },
      include: { items: true },
    });
    const published = certification.categories.flatMap(
      ({ questions }) => questions,
    );
    rows.push({
      slug: plan.slug,
      generated: batches.reduce((sum, batch) => sum + batch.acceptedCount, 0),
      candidates:
        review?.items.filter((item) =>
          ["ACCEPTED", "ACCEPTED_WITH_NOTES"].includes(item.decision ?? ""),
        ).length ?? 0,
      published: published.length,
      mockEligible: published.filter(
        ({ isMockExamEligible }) => isMockExamEligible,
      ).length,
      availabilityStatus: certification.availabilityStatus,
      mockExam: {
        enabled: certification.mockExamEnabled,
        count: certification.examQuestionCount,
        duration: certification.examDurationMinutes,
        passing: certification.passingScorePercent,
      },
      categories: Object.fromEntries(
        certification.categories.map(({ slug, questions }) => [
          slug,
          questions.length,
        ]),
      ),
      difficulties: Object.fromEntries(
        ["EASY", "MEDIUM", "HARD"].map((difficulty) => [
          difficulty,
          published.filter((question) => question.difficulty === difficulty)
            .length,
        ]),
      ),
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
      usage: {
        calls:
          batches.reduce((sum, batch) => sum + batch.apiCallCount, 0) +
          (review?.apiCallCount ?? 0),
        inputTokens:
          batches.reduce((sum, batch) => sum + batch.inputTokens, 0) +
          (review?.inputTokens ?? 0),
        outputTokens:
          batches.reduce((sum, batch) => sum + batch.outputTokens, 0) +
          (review?.outputTokens ?? 0),
        totalTokens:
          batches.reduce((sum, batch) => sum + batch.totalTokens, 0) +
          (review?.totalTokens ?? 0),
        costMicrosUsd:
          batches.reduce(
            (sum, batch) => sum + batch.estimatedCostMicrosUsd,
            0,
          ) + (review?.estimatedCostMicrosUsd ?? 0),
      },
    });
  }
  console.log(JSON.stringify(rows, null, 2));
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "REPORT_FAILED");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
