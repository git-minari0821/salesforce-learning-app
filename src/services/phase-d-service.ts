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
  PHASE_D_GENERATION_PREFIX,
  PHASE_D_MAX_API_CALLS,
  PHASE_D_REVIEW_VERSION,
  PHASE_D_TOTAL_BUDGET_MICROS_USD,
  phaseDDifficulties,
  phaseDPlan,
} from "@/services/phase-d-config";

export * from "@/services/phase-d-config";

const slug = phaseDPlan.slug;

export async function phaseDUsage() {
  const certification = await db.certification.findUniqueOrThrow({
    where: { slug },
    select: { id: true },
  });
  const [generation, review] = await Promise.all([
    db.questionGenerationBatch.aggregate({
      where: {
        certificationId: certification.id,
        promptVersion: { startsWith: PHASE_D_GENERATION_PREFIX },
      },
      _sum: { apiCallCount: true, estimatedCostMicrosUsd: true },
    }),
    db.finalReviewBatch.aggregate({
      where: {
        certificationId: certification.id,
        promptVersion: { startsWith: PHASE_D_REVIEW_VERSION },
      },
      _sum: { apiCallCount: true, estimatedCostMicrosUsd: true },
    }),
  ]);
  return {
    calls:
      (generation._sum.apiCallCount ?? 0) + (review._sum.apiCallCount ?? 0),
    costMicrosUsd:
      (generation._sum.estimatedCostMicrosUsd ?? 0) +
      (review._sum.estimatedCostMicrosUsd ?? 0),
  };
}

/** 承認済みの合計上限を超える前に止める。reserve は次の処理で使う見込み額。 */
async function assertBudget(reserve: number) {
  const usage = await phaseDUsage();
  if (usage.calls >= PHASE_D_MAX_API_CALLS)
    throw new Error("PHASE_D_API_LIMIT_REACHED");
  if (usage.costMicrosUsd + reserve > PHASE_D_TOTAL_BUDGET_MICROS_USD)
    throw new Error("PHASE_D_BUDGET_EXHAUSTED");
  return usage;
}

export async function reviewPhaseD(adminId: string) {
  await assertBudget(720_000);
  const options = {
    sourcePromptPrefix: `${PHASE_D_GENERATION_PREFIX}:${slug}`,
    reviewPromptVersion: `${PHASE_D_REVIEW_VERSION}:${slug}`,
  };
  await ensurePhase25Batches(adminId, {
    ...options,
    maxApiCalls: 16,
    budgetMicrosUsd: 1_280_000,
  });
  await runPhase25FinalReviews({
    ...options,
    apiLimit: 16,
    budgetMicrosUsd: 1_280_000,
  });
  return assertBudget(0);
}

export async function runPhaseD(adminId: string) {
  await assertBudget(2_600_000);
  const batch = await createGenerationBatch({
    adminId,
    certificationSlug: slug,
    plans: buildGenerationPlan(phaseDPlan.categories, phaseDDifficulties),
    promptVersion: `${PHASE_D_GENERATION_PREFIX}:${slug}`,
    maxApiCalls: 34,
    budgetMicrosUsd: 2_600_000,
  });
  await runPhase20Batch(batch.id);
  return reviewPhaseD(adminId);
}

export async function supplementPhaseD(adminId: string, count: number) {
  await assertBudget(450_000);
  const certification = await db.certification.findUniqueOrThrow({
    where: { slug },
    select: { id: true },
  });
  const accepted = await db.finalReviewItem.findMany({
    where: {
      decision: { in: ["ACCEPTED", "ACCEPTED_WITH_NOTES"] },
      question: { certificationId: certification.id },
      batch: { promptVersion: `${PHASE_D_REVIEW_VERSION}:${slug}` },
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
    allocateDeficits(phaseDPlan.categories, categoryCounts, count),
    allocateDeficits(
      phaseDDifficulties,
      difficultyCounts,
      count,
    ) as readonly (readonly ["EASY" | "MEDIUM" | "HARD", number])[],
  );
  const sequence = await db.questionGenerationBatch.count({
    where: {
      certificationId: certification.id,
      promptVersion: {
        startsWith: `${PHASE_D_GENERATION_PREFIX}:${slug}:supplement-v`,
      },
    },
  });
  const batch = await createGenerationBatch({
    adminId,
    certificationSlug: slug,
    plans,
    promptVersion: `${PHASE_D_GENERATION_PREFIX}:${slug}:supplement-v${sequence + 1}`,
    maxApiCalls: Math.max(4, plans.length * 3),
    budgetMicrosUsd: Math.min(
      600_000,
      Math.max(300_000, plans.length * 150_000),
    ),
  });
  await runPhase20Batch(batch.id);
  return reviewPhaseD(adminId);
}
