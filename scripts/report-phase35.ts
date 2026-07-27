import "dotenv/config";
import { db } from "../src/lib/db";
import { PHASE35_GENERATION_PREFIX, PHASE35_REVIEW_VERSION, phase35Plans } from "../src/services/phase35-service";

async function main() {
  const rows = [];
  for (const plan of phase35Plans) {
    const certification = await db.certification.findUniqueOrThrow({
      where: { slug: plan.slug },
      include: {
        categories: { orderBy: { sortOrder: "asc" }, include: { _count: { select: { questions: { where: { status: "PUBLISHED", deletedAt: null } } } } } },
        _count: { select: { questions: { where: { status: "PUBLISHED", deletedAt: null } } } },
      },
    });
    const batches = await db.questionGenerationBatch.findMany({
      where: { certificationId: certification.id, promptVersion: { startsWith: `${PHASE35_GENERATION_PREFIX}:${plan.slug}` } },
    });
    const review = await db.finalReviewBatch.findUnique({
      where: { certificationId_promptVersion: { certificationId: certification.id, promptVersion: `${PHASE35_REVIEW_VERSION}:${plan.slug}` } },
      include: { items: true },
    });
    const candidates = review?.items.filter((item) => ["ACCEPTED", "ACCEPTED_WITH_NOTES"].includes(item.decision ?? "")).length ?? 0;
    const candidateQuestions = await db.question.findMany({
      where: { certificationId: certification.id, finalReview: { decision: { in: ["ACCEPTED", "ACCEPTED_WITH_NOTES"] }, batch: { promptVersion: `${PHASE35_REVIEW_VERSION}:${plan.slug}` } } },
      select: { difficulty: true, category: { select: { name: true } } },
    });
    rows.push({
      slug: plan.slug,
      generated: batches.reduce((sum, row) => sum + row.acceptedCount, 0),
      candidates,
      published: certification._count.questions,
      decisions: Object.fromEntries(["ACCEPTED", "ACCEPTED_WITH_NOTES", "NEEDS_REVISION", "ON_HOLD", "EXCLUDED"].map((decision) => [decision, review?.items.filter((item) => item.decision === decision).length ?? 0])),
      categories: Object.fromEntries(candidateQuestions.reduce((map, item) => map.set(item.category.name, (map.get(item.category.name) ?? 0) + 1), new Map<string, number>())),
      difficulties: Object.fromEntries(candidateQuestions.reduce((map, item) => map.set(item.difficulty, (map.get(item.difficulty) ?? 0) + 1), new Map<string, number>())),
      usage: {
        calls: batches.reduce((sum, row) => sum + row.apiCallCount, 0) + (review?.apiCallCount ?? 0),
        inputTokens: batches.reduce((sum, row) => sum + row.inputTokens, 0) + (review?.inputTokens ?? 0),
        outputTokens: batches.reduce((sum, row) => sum + row.outputTokens, 0) + (review?.outputTokens ?? 0),
        totalTokens: batches.reduce((sum, row) => sum + row.totalTokens, 0) + (review?.totalTokens ?? 0),
        costMicrosUsd: batches.reduce((sum, row) => sum + row.estimatedCostMicrosUsd, 0) + (review?.estimatedCostMicrosUsd ?? 0),
      },
    });
  }
  console.log(JSON.stringify(rows, null, 2));
}
main().catch((error) => { console.error(error instanceof Error ? error.message : "REPORT_FAILED"); process.exitCode = 1; }).finally(() => db.$disconnect());
