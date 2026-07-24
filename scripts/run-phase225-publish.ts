import "dotenv/config";

import {
  phase22CandidateIds,
  phase22KnownExcludedIds,
  phase22KnownNeedsRevisionIds,
  phase22KnownOnHoldIds,
  PHASE22_ADMINISTRATOR_SLUG,
} from "../src/data/phase22-review-candidates";
import { db } from "../src/lib/db";

const EXPECTED_SELECTION_VERSION = 1;
const REVIEW_STANDARD =
  "Platform Administrator exam blueprint effective 2025-12-15; verified 2026-07-24 against official Salesforce exam guidance and Help.";

const plans = [
  {
    ids: phase22CandidateIds,
    decision: "ACCEPTED",
    note: `${REVIEW_STANDARD} Current-scope and official-spec review passed.`,
  },
  {
    ids: phase22KnownNeedsRevisionIds,
    decision: "NEEDS_REVISION",
    note: `${REVIEW_STANDARD} Revision required before publication.`,
  },
  {
    ids: phase22KnownOnHoldIds,
    decision: "ON_HOLD",
    note: `${REVIEW_STANDARD} Held because publication confidence threshold was not met.`,
  },
  {
    ids: phase22KnownExcludedIds,
    decision: "EXCLUDED",
    note: `${REVIEW_STANDARD} Excluded due to duplication or quality criteria.`,
  },
] as const;

async function main() {
  const allIds = plans.flatMap(({ ids }) => [...ids]);
  if (allIds.length !== 97 || new Set(allIds).size !== 97)
    throw new Error("INVALID_REVIEW_PARTITION");

  const actor = await db.user.findFirst({
    where: { role: "ADMIN", isActive: true },
    orderBy: [{ lastLoginAt: "desc" }, { createdAt: "asc" }],
    select: { id: true },
  });
  if (!actor) throw new Error("ACTIVE_ADMIN_NOT_FOUND");

  const result = await db.$transaction(
    async (tx) => {
      const questions = await tx.question.findMany({
        where: { id: { in: allIds } },
        select: {
          id: true,
          version: true,
          status: true,
          verifiedAt: true,
          reviewedAt: true,
          reviewedById: true,
          isMockExamEligible: true,
          deletedAt: true,
          generationSource: true,
          generationBatchId: true,
          aiQualityReviewStatus: true,
          certification: { select: { slug: true } },
        },
      });
      if (questions.length !== 97) throw new Error("QUESTION_COUNT_MISMATCH");

      for (const question of questions) {
        if (
          question.certification.slug !== PHASE22_ADMINISTRATOR_SLUG ||
          question.generationSource !== "AI" ||
          !question.generationBatchId ||
          question.aiQualityReviewStatus !== "PASSED" ||
          question.status !== "DRAFT" ||
          question.version !== EXPECTED_SELECTION_VERSION ||
          question.deletedAt ||
          question.verifiedAt ||
          question.reviewedAt ||
          question.reviewedById ||
          question.isMockExamEligible
        )
          throw new Error(`PRECONDITION_FAILED:${question.id}`);
      }

      let reviewAuditCount = 0;
      for (const plan of plans) {
        for (const questionId of plan.ids) {
          const question = questions.find(({ id }) => id === questionId);
          if (!question) throw new Error(`MISSING_QUESTION:${questionId}`);
          const updated = await tx.question.updateMany({
            where: {
              id: questionId,
              version: EXPECTED_SELECTION_VERSION,
              status: "DRAFT",
              deletedAt: null,
              generationSource: "AI",
              aiQualityReviewStatus: "PASSED",
              certification: { slug: PHASE22_ADMINISTRATOR_SLUG },
            },
            data: {
              manualReviewStatus: plan.decision,
              manualReviewNote: plan.note,
              manualReviewedAt: new Date(),
              manualReviewedById: actor.id,
              version: { increment: 1 },
            },
          });
          if (updated.count !== 1)
            throw new Error(`REVIEW_VERSION_CONFLICT:${questionId}`);
          await tx.questionPublicationAudit.create({
            data: {
              actorUserId: actor.id,
              questionId,
              actionType: "REVIEW_DECISION_CHANGED",
              previousStatus: "DRAFT",
              newStatus: "DRAFT",
              previousVerifiedAt: null,
              newVerifiedAt: null,
              previousIsMockExamEligible: false,
              newIsMockExamEligible: false,
            },
          });
          reviewAuditCount += 1;
        }
      }

      const publishCandidates = await tx.question.findMany({
        where: {
          id: { in: [...phase22CandidateIds] },
          certification: { slug: PHASE22_ADMINISTRATOR_SLUG },
          generationSource: "AI",
          generationBatchId: { not: null },
          aiQualityReviewStatus: "PASSED",
          manualReviewStatus: "ACCEPTED",
          status: "DRAFT",
          version: EXPECTED_SELECTION_VERSION + 1,
          deletedAt: null,
        },
        select: {
          id: true,
          version: true,
          status: true,
          verifiedAt: true,
          isMockExamEligible: true,
        },
      });
      if (publishCandidates.length !== phase22CandidateIds.length)
        throw new Error("PUBLISH_PRECONDITION_FAILED");

      const publishedAt = new Date();
      let publicationAuditCount = 0;
      for (const question of publishCandidates) {
        const updated = await tx.question.updateMany({
          where: {
            id: question.id,
            version: EXPECTED_SELECTION_VERSION + 1,
            status: "DRAFT",
            manualReviewStatus: "ACCEPTED",
            deletedAt: null,
          },
          data: {
            status: "PUBLISHED",
            verifiedAt: publishedAt,
            reviewedAt: publishedAt,
            reviewedById: actor.id,
            isMockExamEligible: true,
            version: { increment: 1 },
          },
        });
        if (updated.count !== 1)
          throw new Error(`PUBLISH_VERSION_CONFLICT:${question.id}`);
        await tx.questionPublicationAudit.create({
          data: {
            actorUserId: actor.id,
            questionId: question.id,
            actionType: "PUBLISHED_FOR_MOCK_EXAM",
            previousStatus: question.status,
            newStatus: "PUBLISHED",
            previousVerifiedAt: question.verifiedAt,
            newVerifiedAt: publishedAt,
            previousIsMockExamEligible: question.isMockExamEligible,
            newIsMockExamEligible: true,
          },
        });
        publicationAuditCount += 1;
      }

      return {
        reviewed: questions.length,
        accepted: phase22CandidateIds.length,
        needsRevision: phase22KnownNeedsRevisionIds.length,
        onHold: phase22KnownOnHoldIds.length,
        excluded: phase22KnownExcludedIds.length,
        published: publishCandidates.length,
        reviewAuditCount,
        publicationAuditCount,
      };
    },
    { isolationLevel: "Serializable", timeout: 120_000 },
  );

  console.log(JSON.stringify(result));
}

main()
  .catch((error) => {
    console.error(
      error instanceof Error ? error.message : "PHASE225_PUBLISH_FAILED",
    );
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
