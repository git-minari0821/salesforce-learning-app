import "dotenv/config";

import { db } from "../src/lib/db";

async function main() {
  const certification = await db.certification.findUniqueOrThrow({
    where: { slug: "salesforce-certified-administrator" },
    select: { id: true },
  });
  const [
    reviewGroups,
    categoryGroups,
    difficultyGroups,
    auditGroups,
    invalidNonAccepted,
    invalidAccepted,
    temporaryUsers,
    temporarySessions,
  ] = await Promise.all([
    db.question.groupBy({
      by: ["manualReviewStatus", "status"],
      where: {
        certificationId: certification.id,
        generationBatchId: { not: null },
      },
      _count: true,
    }),
    db.question.groupBy({
      by: ["categoryId"],
      where: {
        certificationId: certification.id,
        generationBatchId: { not: null },
        manualReviewStatus: "ACCEPTED",
        status: "PUBLISHED",
      },
      _count: true,
    }),
    db.question.groupBy({
      by: ["difficulty"],
      where: {
        certificationId: certification.id,
        generationBatchId: { not: null },
        manualReviewStatus: "ACCEPTED",
        status: "PUBLISHED",
      },
      _count: true,
    }),
    db.questionPublicationAudit.groupBy({
      by: ["actionType"],
      where: {
        question: {
          certificationId: certification.id,
          generationBatchId: { not: null },
        },
      },
      _count: true,
    }),
    db.question.count({
      where: {
        certificationId: certification.id,
        generationBatchId: { not: null },
        manualReviewStatus: {
          in: ["NEEDS_REVISION", "ON_HOLD", "EXCLUDED"],
        },
        status: { not: "DRAFT" },
      },
    }),
    db.question.count({
      where: {
        certificationId: certification.id,
        generationBatchId: { not: null },
        manualReviewStatus: "ACCEPTED",
        OR: [
          { status: { not: "PUBLISHED" } },
          { verifiedAt: null },
          { reviewedAt: null },
          { reviewedById: null },
          { isMockExamEligible: false },
          { version: { not: 3 } },
        ],
      },
    }),
    db.user.count({
      where: { email: { startsWith: "phase225-" } },
    }),
    db.mockExamSession.count({
      where: { user: { email: { startsWith: "phase225-" } } },
    }),
  ]);
  const categoryIds = categoryGroups.map(({ categoryId }) => categoryId);
  const categories = await db.category.findMany({
    where: { id: { in: categoryIds } },
    select: { id: true, slug: true },
  });
  const categorySlug = new Map(categories.map(({ id, slug }) => [id, slug]));

  console.log(
    JSON.stringify({
      reviewGroups,
      categoryCounts: categoryGroups
        .map((group) => ({
          category: categorySlug.get(group.categoryId),
          count: group._count,
        }))
        .sort((a, b) => (a.category ?? "").localeCompare(b.category ?? "")),
      difficultyCounts: difficultyGroups,
      auditGroups,
      invalidNonAccepted,
      invalidAccepted,
      temporaryUsers,
      temporarySessions,
    }),
  );
}

main()
  .catch((error) => {
    console.error(
      error instanceof Error ? error.message : "PHASE225_POSTCHECK_FAILED",
    );
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
