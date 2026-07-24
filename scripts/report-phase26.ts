import "dotenv/config";
import { db } from "../src/lib/db";
import {
  PHASE26_GENERATION_PREFIX,
  PHASE26_REVIEW_VERSION,
} from "../src/services/phase26-supplement-service";

const baseReviewVersion = "phase25-final-review-2026-07-v1";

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
    select: { id: true, slug: true, name: true },
  });
  const report = [];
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
        batch: {
          certificationId: certification.id,
          promptVersion: { in: [baseReviewVersion, PHASE26_REVIEW_VERSION] },
        },
      },
      select: {
        decision: true,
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
    const supplementItems = await db.finalReviewItem.findMany({
      where: {
        batch: {
          certificationId: certification.id,
          promptVersion: PHASE26_REVIEW_VERSION,
        },
      },
      select: { decision: true },
    });
    const savedPhase26Drafts = await db.question.count({
      where: {
        certificationId: certification.id,
        generationBatch: {
          promptVersion: { startsWith: PHASE26_GENERATION_PREFIX },
        },
      },
    });
    const phase26InvariantViolations = await db.question.count({
      where: {
        certificationId: certification.id,
        generationBatch: {
          promptVersion: { startsWith: PHASE26_GENERATION_PREFIX },
        },
        OR: [
          { status: { not: "DRAFT" } },
          { verifiedAt: { not: null } },
          { reviewedAt: { not: null } },
          { isMockExamEligible: true },
        ],
      },
    });
    const categoryCounts = Object.fromEntries(
      [...new Set(candidates.map((item) => item.question.category.name))].map(
        (category) => [
          category,
          candidates.filter(
            (item) => item.question.category.name === category,
          ).length,
        ],
      ),
    );
    const difficultyCounts = Object.fromEntries(
      ["EASY", "MEDIUM", "HARD"].map((difficulty) => [
        difficulty,
        candidates.filter(
          (item) => item.question.difficulty === difficulty,
        ).length,
      ]),
    );
    report.push({
      certification: certification.slug,
      existingPublished: published,
      publishCandidates: candidates.length,
      projectedPublished: published + candidates.length,
      shortageTo120: Math.max(0, 120 - published - candidates.length),
      phase26: {
        savedDrafts: savedPhase26Drafts,
        reviewed: supplementItems.length,
        accepted: supplementItems.filter(
          ({ decision }) => decision === "ACCEPTED",
        ).length,
        acceptedWithNotes: supplementItems.filter(
          ({ decision }) => decision === "ACCEPTED_WITH_NOTES",
        ).length,
        needsRevision: supplementItems.filter(
          ({ decision }) => decision === "NEEDS_REVISION",
        ).length,
        excluded: supplementItems.filter(
          ({ decision }) => decision === "EXCLUDED",
        ).length,
      },
      invariantViolations: candidates.filter(
        ({ question }) =>
          question.status !== "DRAFT" ||
          question.verifiedAt !== null ||
          question.reviewedAt !== null ||
          question.isMockExamEligible,
      ).length + phase26InvariantViolations,
      categoryCounts,
      difficultyCounts,
    });
  }
  const generation = await db.questionGenerationBatch.aggregate({
    where: { promptVersion: { startsWith: PHASE26_GENERATION_PREFIX } },
    _sum: {
      targetCount: true,
      acceptedCount: true,
      rejectedCount: true,
      apiCallCount: true,
      inputTokens: true,
      outputTokens: true,
      totalTokens: true,
      estimatedCostMicrosUsd: true,
    },
  });
  const review = await db.finalReviewBatch.aggregate({
    where: { promptVersion: PHASE26_REVIEW_VERSION },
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
        certifications: report,
        generated: generation._sum,
        actualGeneratedOutputs:
          (generation._sum.acceptedCount ?? 0) +
          (generation._sum.rejectedCount ?? 0),
        usage: {
          calls:
            (generation._sum.apiCallCount ?? 0) +
            (review._sum.apiCallCount ?? 0),
          inputTokens:
            (generation._sum.inputTokens ?? 0) +
            (review._sum.inputTokens ?? 0),
          outputTokens:
            (generation._sum.outputTokens ?? 0) +
            (review._sum.outputTokens ?? 0),
          totalTokens:
            (generation._sum.totalTokens ?? 0) +
            (review._sum.totalTokens ?? 0),
          estimatedCostUsd:
            ((generation._sum.estimatedCostMicrosUsd ?? 0) +
              (review._sum.estimatedCostMicrosUsd ?? 0)) /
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
