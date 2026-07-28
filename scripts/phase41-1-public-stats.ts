import "dotenv/config";
import { db } from "../src/lib/db";

async function main() {
  const certifications = await db.certification.findMany({
    where: {
      isPublished: true,
      isVisible: true,
      AND: [
        {
          OR: [
            { availabilityStatus: "CURRENT" },
            { availabilityStatus: "AVAILABLE" },
          ],
        },
        {
          OR: [{ retirementStatus: null }, { retirementStatus: "ACTIVE" }],
        },
      ],
    },
    select: {
      id: true,
      slug: true,
      mockExamEnabled: true,
      examQuestionCount: true,
      _count: {
        select: {
          questions: {
            where: { status: "PUBLISHED", deletedAt: null },
          },
        },
      },
      questions: {
        where: {
          status: "PUBLISHED",
          deletedAt: null,
          isMockExamEligible: true,
          verifiedAt: { not: null },
        },
        select: { id: true },
      },
    },
  });
  const publishedStatusDistribution = await db.certification.groupBy({
    by: ["availabilityStatus", "retirementStatus", "isVisible", "isPublished"],
    where: { isPublished: true },
    _count: { _all: true },
  });
  const allPublishedVisible = await db.certification.findMany({
    where: { isPublished: true, isVisible: true },
    select: {
      slug: true,
      availabilityStatus: true,
      retirementStatus: true,
      _count: {
        select: {
          questions: { where: { status: "PUBLISHED", deletedAt: null } },
        },
      },
    },
  });
  console.log(
    JSON.stringify({
      publishedCertificationCount: certifications.length,
      publishedQuestionCount: certifications.reduce(
        (sum, item) => sum + item._count.questions,
        0,
      ),
      mockExamEnabledCertificationCount: certifications.filter(
        (item) =>
          item.mockExamEnabled &&
          item.examQuestionCount !== null &&
          item.questions.length >= item.examQuestionCount,
      ).length,
      rows: certifications.map((item) => ({
        slug: item.slug,
        published: item._count.questions,
        mockEligible: item.questions.length,
        examQuestionCount: item.examQuestionCount,
      })),
      publishedStatusDistribution,
      allPublishedVisible,
    }),
  );
}

main()
  .catch((error) => {
    console.error(
      JSON.stringify({
        name: error instanceof Error ? error.name : "Error",
        code:
          typeof error === "object" && error && "code" in error
            ? String(error.code)
            : null,
      }),
    );
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
