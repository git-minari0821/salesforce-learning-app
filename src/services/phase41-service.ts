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
import { allocateDeficits } from "@/services/phase26-supplement-service";
import {
  PHASE41_GENERATION_PREFIX,
  PHASE41_MAX_API_CALLS,
  PHASE41_REVIEW_VERSION,
  PHASE41_TOTAL_BUDGET_MICROS_USD,
  phase41Plans,
} from "@/services/phase41-config";

export * from "@/services/phase41-config";

const difficulties = [
  ["EASY", 12],
  ["MEDIUM", 36],
  ["HARD", 12],
] as const;
type Slug = (typeof phase41Plans)[number]["slug"];

export async function phase41Usage() {
  const certifications = await db.certification.findMany({
    where: { slug: { in: phase41Plans.map(({ slug }) => slug) } },
    select: { id: true },
  });
  const ids = certifications.map(({ id }) => id);
  const [generation, review] = await Promise.all([
    db.questionGenerationBatch.aggregate({
      where: {
        certificationId: { in: ids },
        promptVersion: { startsWith: PHASE41_GENERATION_PREFIX },
      },
      _sum: {
        apiCallCount: true,
        inputTokens: true,
        cachedInputTokens: true,
        outputTokens: true,
        reasoningTokens: true,
        totalTokens: true,
        estimatedCostMicrosUsd: true,
      },
    }),
    db.finalReviewBatch.aggregate({
      where: {
        certificationId: { in: ids },
        promptVersion: { startsWith: PHASE41_REVIEW_VERSION },
      },
      _sum: {
        apiCallCount: true,
        inputTokens: true,
        cachedInputTokens: true,
        outputTokens: true,
        reasoningTokens: true,
        totalTokens: true,
        estimatedCostMicrosUsd: true,
      },
    }),
  ]);
  const sum = <T extends number | null | undefined>(a: T, b: T) =>
    (a ?? 0) + (b ?? 0);
  return {
    calls: sum(generation._sum.apiCallCount, review._sum.apiCallCount),
    inputTokens: sum(generation._sum.inputTokens, review._sum.inputTokens),
    cachedInputTokens: sum(
      generation._sum.cachedInputTokens,
      review._sum.cachedInputTokens,
    ),
    outputTokens: sum(generation._sum.outputTokens, review._sum.outputTokens),
    reasoningTokens: sum(
      generation._sum.reasoningTokens,
      review._sum.reasoningTokens,
    ),
    totalTokens: sum(generation._sum.totalTokens, review._sum.totalTokens),
    costMicrosUsd: sum(
      generation._sum.estimatedCostMicrosUsd,
      review._sum.estimatedCostMicrosUsd,
    ),
  };
}

async function assertBudget(reserve: number) {
  const usage = await phase41Usage();
  if (usage.calls >= PHASE41_MAX_API_CALLS)
    throw new Error("PHASE41_API_LIMIT_REACHED");
  if (usage.costMicrosUsd + reserve > PHASE41_TOTAL_BUDGET_MICROS_USD)
    throw new Error("PHASE41_BUDGET_EXHAUSTED");
  return usage;
}

export async function reviewPhase41(adminId: string, slug: Slug) {
  await assertBudget(640_000);
  await ensurePhase25Batches(adminId, {
    sourcePromptPrefix: `${PHASE41_GENERATION_PREFIX}:${slug}`,
    reviewPromptVersion: `${PHASE41_REVIEW_VERSION}:${slug}`,
    maxApiCalls: 16,
    budgetMicrosUsd: 1_280_000,
  });
  await runPhase25FinalReviews({
    sourcePromptPrefix: `${PHASE41_GENERATION_PREFIX}:${slug}`,
    reviewPromptVersion: `${PHASE41_REVIEW_VERSION}:${slug}`,
    apiLimit: 16,
    budgetMicrosUsd: 1_280_000,
  });
  await assertBudget(0);
}

export async function runPhase41(adminId: string, slug: Slug) {
  const config = phase41Plans.find((item) => item.slug === slug);
  if (!config) throw new Error("PHASE41_CERTIFICATION_NOT_SUPPORTED");
  await assertBudget(2_500_000);
  const batch = await createGenerationBatch({
    adminId,
    certificationSlug: slug,
    plans: buildGenerationPlan(config.categories, difficulties),
    promptVersion: `${PHASE41_GENERATION_PREFIX}:${slug}`,
    maxApiCalls: 32,
    budgetMicrosUsd: 2_400_000,
  });
  await runPhase20Batch(batch.id);
  await reviewPhase41(adminId, slug);
}

export async function supplementPhase41(
  adminId: string,
  slug: Slug,
  count: number,
) {
  const config = phase41Plans.find((item) => item.slug === slug);
  if (!config) throw new Error("PHASE41_CERTIFICATION_NOT_SUPPORTED");
  await assertBudget(450_000);
  const certification = await db.certification.findUniqueOrThrow({
    where: { slug },
    select: { id: true },
  });
  const accepted = await db.finalReviewItem.findMany({
    where: {
      decision: { in: ["ACCEPTED", "ACCEPTED_WITH_NOTES"] },
      question: { certificationId: certification.id },
      batch: { promptVersion: `${PHASE41_REVIEW_VERSION}:${slug}` },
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
        startsWith: `${PHASE41_GENERATION_PREFIX}:${slug}:supplement-v`,
      },
    },
  });
  const batch = await createGenerationBatch({
    adminId,
    certificationSlug: slug,
    plans,
    promptVersion: `${PHASE41_GENERATION_PREFIX}:${slug}:supplement-v${sequence + 1}`,
    maxApiCalls: Math.max(4, plans.length * 3),
    budgetMicrosUsd: Math.min(
      600_000,
      Math.max(300_000, plans.length * 150_000),
    ),
  });
  await runPhase20Batch(batch.id);
  await reviewPhase41(adminId, slug);
}
