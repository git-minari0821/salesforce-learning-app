import "dotenv/config";

import { db } from "../src/lib/db";

async function main() {
  const [
    certifications,
    answers,
    practiceSessions,
    mockExamSessions,
    users,
    migrations,
  ] = await Promise.all([
    db.certification.findMany({
      where: {
        slug: {
          in: [
            "salesforce-certified-administrator",
            "salesforce-certified-platform-app-builder",
            "salesforce-certified-platform-developer-i",
          ],
        },
      },
      orderBy: { slug: "asc" },
      select: {
        slug: true,
        _count: { select: { questions: true } },
        questions: {
          select: {
            status: true,
            verifiedAt: true,
            isMockExamEligible: true,
          },
        },
      },
    }),
    db.answer.count(),
    db.practiceSession.count(),
    db.mockExamSession.count(),
    db.user.count(),
    db.$queryRaw<Array<{ count: bigint }>>`
      SELECT COUNT(*)::bigint AS count FROM "_prisma_migrations"
      WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL
    `,
  ]);

  console.log(
    JSON.stringify({
      certifications: certifications.map((certification) => ({
        slug: certification.slug,
        total: certification._count.questions,
        published: certification.questions.filter(
          ({ status }) => status === "PUBLISHED",
        ).length,
        draft: certification.questions.filter(
          ({ status }) => status === "DRAFT",
        ).length,
        mockEligible: certification.questions.filter(
          ({ status, verifiedAt, isMockExamEligible }) =>
            status === "PUBLISHED" &&
            verifiedAt !== null &&
            isMockExamEligible,
        ).length,
      })),
      answers,
      practiceSessions,
      mockExamSessions,
      users,
      appliedMigrations: Number(migrations[0]?.count ?? 0),
      phase27PublicationAudits: await db.questionPublicationAudit.count({
        where: { finalReviewDecision: { not: null } },
      }),
    }),
  );
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "SNAPSHOT_FAILED");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
