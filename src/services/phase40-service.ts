import { db } from "@/lib/db";
import {
  buildGenerationPlan,
  createGenerationBatch,
  runPhase20Batch,
} from "@/services/phase20-service";
import {
  ensurePhase25Batches,
  runPhase25FinalReviews,
} from "@/services/phase25-final-review-service";
import {
  PHASE40_GENERATION_PREFIX,
  PHASE40_REVIEW_VERSION,
  PHASE40_TOTAL_BUDGET_MICROS_USD,
  phase40Plans,
} from "@/services/phase40-config";
import { allocateDeficits } from "@/services/phase26-supplement-service";

export * from "@/services/phase40-config";

const difficulties = [
  ["EASY", 12],
  ["MEDIUM", 36],
  ["HARD", 12],
] as const;
type Slug = (typeof phase40Plans)[number]["slug"];

export async function phase40Usage() {
  const certifications = await db.certification.findMany({
    where: { slug: { in: phase40Plans.map(({ slug }) => slug) } },
    select: { id: true },
  });
  const certificationIds = certifications.map(({ id }) => id);
  const [generation, review] = await Promise.all([
    db.questionGenerationBatch.aggregate({
      where: {
        certificationId: { in: certificationIds },
        promptVersion: { startsWith: PHASE40_GENERATION_PREFIX },
      },
      _sum: {
        apiCallCount: true,
        inputTokens: true,
        outputTokens: true,
        totalTokens: true,
        estimatedCostMicrosUsd: true,
      },
    }),
    db.finalReviewBatch.aggregate({
      where: {
        certificationId: { in: certificationIds },
        promptVersion: { startsWith: PHASE40_REVIEW_VERSION },
      },
      _sum: {
        apiCallCount: true,
        inputTokens: true,
        outputTokens: true,
        totalTokens: true,
        estimatedCostMicrosUsd: true,
      },
    }),
  ]);
  return {
    calls:
      (generation._sum.apiCallCount ?? 0) + (review._sum.apiCallCount ?? 0),
    inputTokens:
      (generation._sum.inputTokens ?? 0) + (review._sum.inputTokens ?? 0),
    outputTokens:
      (generation._sum.outputTokens ?? 0) + (review._sum.outputTokens ?? 0),
    totalTokens:
      (generation._sum.totalTokens ?? 0) + (review._sum.totalTokens ?? 0),
    costMicrosUsd:
      (generation._sum.estimatedCostMicrosUsd ?? 0) +
      (review._sum.estimatedCostMicrosUsd ?? 0),
  };
}

async function assertBudget(reserve = 0) {
  const usage = await phase40Usage();
  if (usage.costMicrosUsd + reserve > PHASE40_TOTAL_BUDGET_MICROS_USD)
    throw new Error("PHASE40_BUDGET_EXHAUSTED");
  return usage;
}

export async function reviewPhase40(adminId: string, slug: Slug) {
  await assertBudget(500_000);
  await ensurePhase25Batches(adminId, {
    sourcePromptPrefix: `${PHASE40_GENERATION_PREFIX}:${slug}`,
    reviewPromptVersion: `${PHASE40_REVIEW_VERSION}:${slug}`,
    maxApiCalls: 24,
    budgetMicrosUsd: 1_500_000,
  });
  await runPhase25FinalReviews({
    sourcePromptPrefix: `${PHASE40_GENERATION_PREFIX}:${slug}`,
    reviewPromptVersion: `${PHASE40_REVIEW_VERSION}:${slug}`,
    apiLimit: 24,
    budgetMicrosUsd: 1_500_000,
  });
  await assertBudget();
}

export async function runPhase40(adminId: string, slug: Slug) {
  const config = phase40Plans.find((item) => item.slug === slug);
  if (!config) throw new Error("PHASE40_CERTIFICATION_NOT_SUPPORTED");
  await assertBudget(1_000_000);
  const existing = await db.questionGenerationBatch.findFirst({
    where: {
      certification: { slug },
      promptVersion: `${PHASE40_GENERATION_PREFIX}:${slug}`,
    },
    select: { id: true },
  });
  const batch =
    existing ??
    (await createGenerationBatch({
      adminId,
      certificationSlug: slug,
      plans: buildGenerationPlan(config.categories, difficulties),
      promptVersion: `${PHASE40_GENERATION_PREFIX}:${slug}`,
      maxApiCalls: 36,
      budgetMicrosUsd: 3_500_000,
    }));
  await runPhase20Batch(batch.id);
  await reviewPhase40(adminId, slug);
}

export async function supplementPhase40(
  adminId: string,
  slug: Slug,
  count: number,
) {
  const config = phase40Plans.find((item) => item.slug === slug);
  if (!config) throw new Error("PHASE40_CERTIFICATION_NOT_SUPPORTED");
  await assertBudget(500_000);
  const certification = await db.certification.findUniqueOrThrow({
    where: { slug },
    select: { id: true },
  });
  const accepted = await db.finalReviewItem.findMany({
    where: {
      decision: { in: ["ACCEPTED", "ACCEPTED_WITH_NOTES"] },
      question: { certificationId: certification.id },
      batch: { promptVersion: `${PHASE40_REVIEW_VERSION}:${slug}` },
    },
    select: {
      question: {
        select: { category: { select: { slug: true } }, difficulty: true },
      },
    },
  });
  const categoryCounts = new Map<string, number>();
  const difficultyCounts = new Map<string, number>();
  for (const { question } of accepted) {
    categoryCounts.set(
      question.category.slug,
      (categoryCounts.get(question.category.slug) ?? 0) + 1,
    );
    difficultyCounts.set(
      question.difficulty,
      (difficultyCounts.get(question.difficulty) ?? 0) + 1,
    );
  }
  const plans = buildGenerationPlan(
    allocateDeficits(config.categories, categoryCounts, count),
    allocateDeficits(
      difficulties,
      difficultyCounts,
      count,
    ) as readonly (readonly ["EASY" | "MEDIUM" | "HARD", number])[],
  );
  const sequence = await db.questionGenerationBatch.count({
    where: {
      certificationId: certification.id,
      promptVersion: {
        startsWith: `${PHASE40_GENERATION_PREFIX}:${slug}:supplement-v`,
      },
    },
  });
  const batch = await createGenerationBatch({
    adminId,
    certificationSlug: slug,
    plans,
    promptVersion: `${PHASE40_GENERATION_PREFIX}:${slug}:supplement-v${sequence + 1}`,
    maxApiCalls: Math.max(6, plans.length * 4),
    budgetMicrosUsd: Math.min(
      1_200_000,
      Math.max(500_000, plans.length * 300_000),
    ),
  });
  await runPhase20Batch(batch.id);
  await reviewPhase40(adminId, slug);
}
