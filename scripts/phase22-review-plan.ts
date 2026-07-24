import "dotenv/config";

import {
  phase22CandidateIds,
  phase22KnownExcludedIds,
  phase22KnownNeedsRevisionIds,
  phase22KnownOnHoldIds,
} from "../src/data/phase22-review-candidates";
import { db } from "../src/lib/db";

async function main() {
  const questions = await db.question.findMany({
    where: { id: { in: [...phase22CandidateIds] } },
    select: {
      id: true,
      difficulty: true,
      category: { select: { slug: true } },
    },
  });

  const categoryCounts = Object.fromEntries(
    [...new Set(questions.map((question) => question.category.slug))]
      .sort()
      .map((slug) => [
        slug,
        questions.filter((question) => question.category.slug === slug).length,
      ]),
  );
  const difficultyCounts = Object.fromEntries(
    ["EASY", "MEDIUM", "HARD"].map((difficulty) => [
      difficulty,
      questions.filter((question) => question.difficulty === difficulty).length,
    ]),
  );
  const classifiedIds = new Set([
    ...phase22CandidateIds,
    ...phase22KnownNeedsRevisionIds,
    ...phase22KnownExcludedIds,
    ...phase22KnownOnHoldIds,
  ]);
  const allPhase20Questions = await db.question.findMany({
    where: {
      generationBatchId: { not: null },
      generationSource: "AI",
      certification: { slug: "salesforce-certified-administrator" },
    },
    select: {
      id: true,
      version: true,
      status: true,
      deletedAt: true,
      generationSource: true,
      generationBatchId: true,
      aiQualityReviewStatus: true,
      verifiedAt: true,
      reviewedAt: true,
      reviewedById: true,
      isMockExamEligible: true,
      certification: { select: { slug: true } },
    },
    orderBy: { id: "asc" },
  });
  const unclassifiedIds = allPhase20Questions
    .map(({ id }) => id)
    .filter((id) => !classifiedIds.has(id as never));
  const preconditionFailures = allPhase20Questions.filter(
    (question) =>
      question.version !== 1 ||
      question.status !== "DRAFT" ||
      question.deletedAt !== null ||
      question.generationSource !== "AI" ||
      question.generationBatchId === null ||
      question.aiQualityReviewStatus !== "PASSED" ||
      question.verifiedAt !== null ||
      question.reviewedAt !== null ||
      question.reviewedById !== null ||
      question.isMockExamEligible ||
      question.certification.slug !== "salesforce-certified-administrator",
  ).length;

  console.log(
    JSON.stringify({
      requested: phase22CandidateIds.length,
      found: questions.length,
      categoryCounts,
      difficultyCounts,
      needsRevision: phase22KnownNeedsRevisionIds.length,
      excluded: phase22KnownExcludedIds.length,
      plannedOnHold: phase22KnownOnHoldIds.length,
      unclassifiedIds,
      preconditionFailures,
    }),
  );
}

main().finally(() => db.$disconnect());
