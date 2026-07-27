import "dotenv/config";
import type { FinalReviewDecision } from "../src/generated/prisma/client";
import { db } from "../src/lib/db";
import {
  PHASE37_REVIEW_VERSION,
  phase37Plans,
} from "../src/services/phase37-service";

async function main() {
  const slug = process.argv[2];
  const plan = phase37Plans.find((item) => item.slug === slug);
  if (!slug || !plan) throw new Error("INVALID_SLUG");

  const actor = await db.user.findFirst({
    where: { role: "ADMIN", isActive: true },
    orderBy: { lastLoginAt: "desc" },
    select: { id: true },
  });
  if (!actor) throw new Error("ACTIVE_ADMIN_NOT_FOUND");

  const fixed: Array<{
    id: string;
    version: number;
    finalReview: { decision: FinalReviewDecision | null } | null;
  }> = [];
  for (const [categorySlug, target] of plan.categories) {
    const selected = await db.question.findMany({
      where: {
        certification: { slug },
        category: { slug: categorySlug },
        status: "DRAFT",
        deletedAt: null,
        generationSource: "AI",
        aiQualityReviewStatus: "PASSED",
        qualityScore: { gte: 87 },
        finalReview: {
          decision: { in: ["ACCEPTED", "ACCEPTED_WITH_NOTES"] },
          batch: { promptVersion: `${PHASE37_REVIEW_VERSION}:${slug}` },
        },
      },
      orderBy: [{ qualityScore: "desc" }, { id: "asc" }],
      take: target,
      select: {
        id: true,
        version: true,
        finalReview: { select: { decision: true } },
      },
    });
    if (selected.length !== target) {
      throw new Error(
        `CATEGORY_TARGET_SHORTFALL:${categorySlug}:${selected.length}/${target}`,
      );
    }
    fixed.push(...selected);
  }
  if (fixed.length !== 120) {
    throw new Error(`FIXED_TARGET_COUNT_MISMATCH:${fixed.length}`);
  }

  const result = await db.$transaction(
    async (tx) => {
      const current = await tx.question.findMany({
        where: { id: { in: fixed.map(({ id }) => id) } },
        select: {
          id: true,
          version: true,
          status: true,
          deletedAt: true,
          generationSource: true,
          aiQualityReviewStatus: true,
          qualityScore: true,
          verifiedAt: true,
          reviewedAt: true,
          isMockExamEligible: true,
          certification: { select: { id: true, slug: true } },
          finalReview: {
            select: {
              decision: true,
              batch: { select: { promptVersion: true } },
            },
          },
        },
      });
      if (current.length !== 120) throw new Error("TARGET_MISSING");

      const now = new Date();
      for (const question of current) {
        const expected = fixed.find(({ id }) => id === question.id);
        if (
          !expected ||
          question.certification.slug !== slug ||
          question.status !== "DRAFT" ||
          question.deletedAt ||
          question.generationSource !== "AI" ||
          question.aiQualityReviewStatus !== "PASSED" ||
          (question.qualityScore ?? 0) < 87 ||
          question.version !== expected.version ||
          question.verifiedAt ||
          question.reviewedAt ||
          question.isMockExamEligible ||
          !["ACCEPTED", "ACCEPTED_WITH_NOTES"].includes(
            question.finalReview?.decision ?? "",
          ) ||
          question.finalReview?.batch.promptVersion !==
            `${PHASE37_REVIEW_VERSION}:${slug}`
        ) {
          throw new Error(`PRECONDITION_FAILED:${question.id}`);
        }
      }

      for (const question of current) {
        const expected = fixed.find(({ id }) => id === question.id)!;
        const updated = await tx.question.updateMany({
          where: {
            id: question.id,
            version: expected.version,
            status: "DRAFT",
            deletedAt: null,
          },
          data: {
            status: "PUBLISHED",
            verifiedAt: now,
            reviewedAt: now,
            reviewedById: actor.id,
            isMockExamEligible: true,
            version: { increment: 1 },
          },
        });
        if (updated.count !== 1) {
          throw new Error(`VERSION_CONFLICT:${question.id}`);
        }
        await tx.questionPublicationAudit.create({
          data: {
            actorUserId: actor.id,
            questionId: question.id,
            actionType: "PUBLISHED_FOR_MOCK_EXAM",
            previousStatus: "DRAFT",
            newStatus: "PUBLISHED",
            previousVerifiedAt: null,
            newVerifiedAt: now,
            previousIsMockExamEligible: false,
            newIsMockExamEligible: true,
            finalReviewDecision: expected.finalReview!.decision,
            reviewedAt: now,
          },
        });
      }

      await tx.certification.update({
        where: { id: current[0].certification.id },
        data: {
          isPublished: true,
          mockExamEnabled: true,
          availabilityStatus: "AVAILABLE",
        },
      });
      return { published: current.length, audits: current.length };
    },
    { isolationLevel: "Serializable", timeout: 120_000 },
  );
  console.log(JSON.stringify(result));
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "PUBLISH_FAILED");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
