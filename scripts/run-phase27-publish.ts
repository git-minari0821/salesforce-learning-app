import "dotenv/config";

import { db } from "../src/lib/db";

const TARGETS = [
  { slug: "salesforce-certified-administrator", expected: 50 },
  { slug: "salesforce-certified-platform-app-builder", expected: 120 },
  { slug: "salesforce-certified-platform-developer-i", expected: 120 },
] as const;

async function main() {
  const actor = await db.user.findFirst({
    where: { role: "ADMIN", isActive: true },
    orderBy: [{ lastLoginAt: "desc" }, { createdAt: "asc" }],
    select: { id: true },
  });
  if (!actor) throw new Error("ACTIVE_ADMIN_NOT_FOUND");

  const fixedTargets = new Map<
    string,
    Array<{ id: string; version: number; decision: "ACCEPTED" | "ACCEPTED_WITH_NOTES" }>
  >();
  for (const target of TARGETS) {
    const questions = await db.question.findMany({
      where: {
        certification: { slug: target.slug },
        status: "DRAFT",
        deletedAt: null,
        generationSource: "AI",
        aiQualityReviewStatus: "PASSED",
        qualityScore: { gte: 87 },
        finalReview: {
          decision: { in: ["ACCEPTED", "ACCEPTED_WITH_NOTES"] },
        },
      },
      orderBy: { id: "asc" },
      select: {
        id: true,
        version: true,
        finalReview: { select: { decision: true } },
      },
    });
    if (questions.length !== target.expected)
      throw new Error(
        `FIXED_TARGET_COUNT_MISMATCH:${target.slug}:${questions.length}`,
      );
    fixedTargets.set(
      target.slug,
      questions.map((question) => ({
        id: question.id,
        version: question.version,
        decision: question.finalReview!.decision as
          | "ACCEPTED"
          | "ACCEPTED_WITH_NOTES",
      })),
    );
  }

  const results = [];
  for (const target of TARGETS) {
    const fixed = fixedTargets.get(target.slug)!;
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
            certification: { select: { slug: true } },
            finalReview: { select: { decision: true } },
          },
        });
        if (current.length !== fixed.length)
          throw new Error(`TARGET_MISSING:${target.slug}`);
        for (const question of current) {
          const frozen = fixed.find(({ id }) => id === question.id);
          if (
            !frozen ||
            question.certification.slug !== target.slug ||
            question.status !== "DRAFT" ||
            question.deletedAt !== null ||
            question.generationSource !== "AI" ||
            question.aiQualityReviewStatus !== "PASSED" ||
            (question.qualityScore ?? 0) < 87 ||
            question.version !== frozen.version ||
            question.verifiedAt !== null ||
            question.reviewedAt !== null ||
            question.isMockExamEligible ||
            question.finalReview?.decision !== frozen.decision
          )
            throw new Error(`PRECONDITION_FAILED:${target.slug}:${question.id}`);
        }

        const publishedAt = new Date();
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
          if (updated.count !== 1)
            throw new Error(`VERSION_CONFLICT:${target.slug}:${question.id}`);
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
              finalReviewDecision: frozen.decision,
              reviewedAt: publishedAt,
            },
          });
        }
        return { slug: target.slug, published: current.length };
      },
      { isolationLevel: "Serializable", timeout: 120_000 },
    );
    results.push(result);
  }

  console.log(JSON.stringify({ results }));
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "PUBLISH_FAILED");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
