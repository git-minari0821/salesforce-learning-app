import "dotenv/config";
import { db } from "../src/lib/db";

const targets = [
  ["salesforce-certified-crm-analytics-consultant", 90, 65, 6],
  ["salesforce-certified-strategy-designer", 105, 70, 4],
] as const;

async function main() {
  const results = [];
  for (const [slug, duration, passing, categoryCount] of targets) {
    const certification = await db.certification.findUniqueOrThrow({
      where: { slug },
      include: {
        categories: {
          include: {
            questions: {
              where: {
                status: "PUBLISHED",
                verifiedAt: { not: null },
                reviewedAt: { not: null },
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
      certification.categories.length !== categoryCount ||
      eligible.length !== 60 ||
      new Set(eligible.map(({ id }) => id)).size !== 60 ||
      !eligible.some(({ questionType }) => questionType === "SINGLE") ||
      !eligible.some(({ questionType }) => questionType === "MULTIPLE")
    )
      throw new Error(`PHASE41_MOCK_PRECONDITION_FAILED:${slug}`);
    results.push({ slug, eligible: eligible.length, duration, passing });
  }
  console.log(JSON.stringify(results));
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "VERIFY_FAILED");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
