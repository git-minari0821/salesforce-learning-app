import "dotenv/config";
import { db } from "../src/lib/db";
import { getPhase24ReviewData } from "../src/services/phase24-review-service";

async function main() {
  const promptPrefix = "phase23-2026-07-v1";
  const certifications = await db.certification.findMany({
  where: {
    questions: {
      some: {
        generationBatch: { promptVersion: { startsWith: promptPrefix } },
      },
    },
  },
  orderBy: { sortOrder: "asc" },
  select: { id: true, slug: true, name: true },
  });

  const report = [];
  for (const certification of certifications) {
    const invariant = await db.question.groupBy({
    by: [
      "status",
      "aiQualityReviewStatus",
      "manualReviewStatus",
      "isMockExamEligible",
    ],
    where: {
      certificationId: certification.id,
      generationBatch: { promptVersion: { startsWith: promptPrefix } },
    },
    _count: true,
    _min: { qualityScore: true, verifiedAt: true, reviewedAt: true },
    });
    const first = await getPhase24ReviewData(certification.slug, 1);
    let similarityWarnings = 0;
    let ruleWarnings = 0;
    const warningQuestions = new Set<string>();
    for (let unit = 1; unit <= first.unitCount; unit += 1) {
      const data =
        unit === 1
          ? first
          : await getPhase24ReviewData(certification.slug, unit);
      for (const question of data.questions) {
        similarityWarnings += question.similarityWarnings.length;
        ruleWarnings += question.warnings.length;
        if (question.similarityWarnings.length || question.warnings.length)
          warningQuestions.add(question.id);
      }
    }
    report.push({
      certification: certification.slug,
      target: first.selected?._count.questions ?? 0,
      units: first.unitCount,
      invariant,
      similarityWarnings,
      ruleWarnings,
      warningQuestionCount: warningQuestions.size,
      provisional: {
        accepted: 0,
        needsRevision: warningQuestions.size,
        onHold: (first.selected?._count.questions ?? 0) - warningQuestions.size,
        excluded: 0,
      },
    });
  }
  console.log(JSON.stringify(report, null, 2));
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "UNKNOWN_ERROR");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
