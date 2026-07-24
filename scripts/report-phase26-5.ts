import "dotenv/config";
import { db } from "../src/lib/db";
import {
  PHASE26_5_GENERATION_PREFIX,
  PHASE26_5_REVIEW_VERSION,
} from "../src/services/phase26-5-supplement-service";

async function main() {
  const certifications = await db.certification.findMany({
    where: {
      slug: {
        in: [
          "salesforce-certified-administrator",
          "salesforce-certified-platform-app-builder",
          "salesforce-certified-platform-developer-i",
        ],
      },
    },
    orderBy: { sortOrder: "asc" },
    select: { id: true, slug: true },
  });
  const result = [];
  for (const certification of certifications) {
    const published = await db.question.count({
      where: {
        certificationId: certification.id,
        status: "PUBLISHED",
        deletedAt: null,
      },
    });
    const candidates = await db.finalReviewItem.findMany({
      where: {
        decision: { in: ["ACCEPTED", "ACCEPTED_WITH_NOTES"] },
        batch: { certificationId: certification.id },
      },
      select: {
        question: {
          select: {
            status: true,
            verifiedAt: true,
            reviewedAt: true,
            isMockExamEligible: true,
            category: { select: { name: true } },
            difficulty: true,
          },
        },
      },
    });
    const phaseItems = await db.finalReviewItem.findMany({
      where: {
        batch: {
          certificationId: certification.id,
          promptVersion: PHASE26_5_REVIEW_VERSION,
        },
      },
      select: { decision: true },
    });
    const generation = await db.questionGenerationBatch.aggregate({
      where: {
        certificationId: certification.id,
        promptVersion: { startsWith: PHASE26_5_GENERATION_PREFIX },
      },
      _sum: {
        targetCount: true,
        acceptedCount: true,
        rejectedCount: true,
      },
    });
    result.push({
      certification: certification.slug,
      generatedPlan: generation._sum.targetCount ?? 0,
      actualGeneratedOutputs:
        (generation._sum.acceptedCount ?? 0) +
        (generation._sum.rejectedCount ?? 0),
      savedDrafts: generation._sum.acceptedCount ?? 0,
      decisions: {
        accepted: phaseItems.filter(({ decision }) => decision === "ACCEPTED")
          .length,
        acceptedWithNotes: phaseItems.filter(
          ({ decision }) => decision === "ACCEPTED_WITH_NOTES",
        ).length,
        needsRevision: phaseItems.filter(
          ({ decision }) => decision === "NEEDS_REVISION",
        ).length,
        excluded: phaseItems.filter(({ decision }) => decision === "EXCLUDED")
          .length,
      },
      projectedPublished: published + candidates.length,
      publishCandidates: candidates.length,
      categoryCounts: Object.fromEntries(
        [...new Set(candidates.map((item) => item.question.category.name))].map(
          (name) => [
            name,
            candidates.filter(
              (item) => item.question.category.name === name,
            ).length,
          ],
        ),
      ),
      difficultyCounts: Object.fromEntries(
        ["EASY", "MEDIUM", "HARD"].map((difficulty) => [
          difficulty,
          candidates.filter(
            (item) => item.question.difficulty === difficulty,
          ).length,
        ]),
      ),
      invariantViolations: candidates.filter(
        ({ question }) =>
          question.status !== "DRAFT" ||
          question.verifiedAt !== null ||
          question.reviewedAt !== null ||
          question.isMockExamEligible,
      ).length,
    });
  }
  const generationUsage = await db.questionGenerationBatch.aggregate({
    where: { promptVersion: { startsWith: PHASE26_5_GENERATION_PREFIX } },
    _sum: {
      apiCallCount: true,
      inputTokens: true,
      outputTokens: true,
      totalTokens: true,
      estimatedCostMicrosUsd: true,
    },
  });
  const reviewUsage = await db.finalReviewBatch.aggregate({
    where: { promptVersion: PHASE26_5_REVIEW_VERSION },
    _sum: {
      apiCallCount: true,
      inputTokens: true,
      outputTokens: true,
      totalTokens: true,
      estimatedCostMicrosUsd: true,
    },
  });
  console.log(
    JSON.stringify(
      {
        certifications: result,
        usage: {
          calls:
            (generationUsage._sum.apiCallCount ?? 0) +
            (reviewUsage._sum.apiCallCount ?? 0),
          inputTokens:
            (generationUsage._sum.inputTokens ?? 0) +
            (reviewUsage._sum.inputTokens ?? 0),
          outputTokens:
            (generationUsage._sum.outputTokens ?? 0) +
            (reviewUsage._sum.outputTokens ?? 0),
          totalTokens:
            (generationUsage._sum.totalTokens ?? 0) +
            (reviewUsage._sum.totalTokens ?? 0),
          estimatedCostUsd:
            ((generationUsage._sum.estimatedCostMicrosUsd ?? 0) +
              (reviewUsage._sum.estimatedCostMicrosUsd ?? 0)) /
            1_000_000,
        },
      },
      null,
      2,
    ),
  );
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "REPORT_FAILED");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
