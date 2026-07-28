import "dotenv/config";
import { db } from "../src/lib/db";

const targets = [
  ["salesforce-certified-marketing-cloud-administrator", 105, 67],
  ["salesforce-certified-marketing-cloud-email-specialist", 90, 67],
  ["salesforce-certified-marketing-cloud-developer", 105, 63],
] as const;

async function main() {
  const results = [];
  for (const [slug, duration, passing] of targets) {
    const certification = await db.certification.findUniqueOrThrow({
      where: { slug },
      include: {
        categories: {
          include: {
            questions: {
              where: {
                status: "PUBLISHED",
                verifiedAt: { not: null },
                isMockExamEligible: true,
                deletedAt: null,
              },
              select: { id: true, questionType: true },
            },
          },
        },
      },
    });
    const eligible = certification.categories.flatMap(
      ({ questions }) => questions,
    );
    if (
      !certification.isPublished ||
      !certification.mockExamEnabled ||
      certification.availabilityStatus !== "AVAILABLE" ||
      certification.examQuestionCount !== 60 ||
      certification.examDurationMinutes !== duration ||
      certification.passingScorePercent !== passing ||
      eligible.length !== 60 ||
      new Set(eligible.map(({ id }) => id)).size !== 60 ||
      !eligible.some(({ questionType }) => questionType === "SINGLE") ||
      !eligible.some(({ questionType }) => questionType === "MULTIPLE")
    )
      throw new Error(`PHASE40_MOCK_PRECONDITION_FAILED:${slug}`);
    results.push({
      slug,
      eligible: eligible.length,
      duration,
      passing,
      categories: certification.categories.length,
      single: eligible.filter(({ questionType }) => questionType === "SINGLE")
        .length,
      multiple: eligible.filter(
        ({ questionType }) => questionType === "MULTIPLE",
      ).length,
    });
  }
  console.log(JSON.stringify(results));
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "VERIFY_FAILED");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
