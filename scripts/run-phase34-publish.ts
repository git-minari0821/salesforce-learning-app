import "dotenv/config";
import { db } from "../src/lib/db";
import { PHASE34_REVIEW_VERSION } from "../src/services/phase34-service";

const slug = process.argv[2];
const expected = Number(process.argv[3] ?? "120");

async function main() {
  if (!slug || !Number.isInteger(expected) || expected < 1)
    throw new Error("INVALID_PUBLISH_ARGUMENTS");
  const actor = await db.user.findFirst({
    where: { role: "ADMIN", isActive: true },
    orderBy: [{ lastLoginAt: "desc" }, { createdAt: "asc" }],
    select: { id: true },
  });
  if (!actor) throw new Error("ACTIVE_ADMIN_NOT_FOUND");
  const fixed = await db.question.findMany({
    where: {
      certification: { slug },
      status: "DRAFT",
      deletedAt: null,
      generationSource: "AI",
      aiQualityReviewStatus: "PASSED",
      qualityScore: { gte: 87 },
      finalReview: {
        decision: { in: ["ACCEPTED", "ACCEPTED_WITH_NOTES"] },
        batch: { promptVersion: `${PHASE34_REVIEW_VERSION}:${slug}` },
      },
    },
    orderBy: { id: "asc" },
    take: expected,
    select: {
      id: true,
      version: true,
      finalReview: { select: { decision: true } },
    },
  });
  if (fixed.length !== expected)
    throw new Error(`FIXED_TARGET_COUNT_MISMATCH:${fixed.length}`);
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
            select: { decision: true, batch: { select: { promptVersion: true } } },
          },
        },
      });
      if (current.length !== fixed.length) throw new Error("TARGET_MISSING");
      const publishedAt = new Date();
      for (const question of current) {
        const frozen = fixed.find(({ id }) => id === question.id);
        if (
          !frozen ||
          question.certification.slug !== slug ||
          question.status !== "DRAFT" ||
          question.deletedAt !== null ||
          question.generationSource !== "AI" ||
          question.aiQualityReviewStatus !== "PASSED" ||
          (question.qualityScore ?? 0) < 87 ||
          question.version !== frozen.version ||
          question.verifiedAt !== null ||
          question.reviewedAt !== null ||
          question.isMockExamEligible ||
          question.finalReview?.decision !== frozen.finalReview?.decision ||
          question.finalReview?.batch.promptVersion !==
            `${PHASE34_REVIEW_VERSION}:${slug}`
        )
          throw new Error(`PRECONDITION_FAILED:${question.id}`);
      }
      for (const question of current) {
        const frozen = fixed.find(({ id }) => id === question.id)!;
        const updated = await tx.question.updateMany({
          where: {
            id: question.id,
            version: frozen.version,
            status: "DRAFT",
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
        if (updated.count !== 1) throw new Error(`VERSION_CONFLICT:${question.id}`);
        await tx.questionPublicationAudit.create({
          data: {
            actorUserId: actor.id,
            questionId: question.id,
            actionType: "PUBLISHED_FOR_MOCK_EXAM",
            previousStatus: "DRAFT",
            newStatus: "PUBLISHED",
            previousVerifiedAt: null,
            newVerifiedAt: publishedAt,
            previousIsMockExamEligible: false,
            newIsMockExamEligible: true,
            finalReviewDecision: frozen.finalReview!.decision,
            reviewedAt: publishedAt,
          },
        });
      }
      const certificationId = current[0].certification.id;
      await tx.certification.update({
        where: { id: certificationId },
        data: { isPublished: true, mockExamEnabled: true },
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
