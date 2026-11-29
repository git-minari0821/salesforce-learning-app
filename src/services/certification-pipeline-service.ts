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
import type { CertificationPipelineConfig } from "@/services/certification-pipeline-configs";

export * from "@/services/certification-pipeline-configs";

type Config = CertificationPipelineConfig;
const slugOf = (config: Config) => config.certification.slug;

export async function pipelineUsage(config: Config) {
  const certification = await db.certification.findUniqueOrThrow({
    where: { slug: slugOf(config) },
    select: { id: true },
  });
  const [generation, review] = await Promise.all([
    db.questionGenerationBatch.aggregate({
      where: {
        certificationId: certification.id,
        promptVersion: { startsWith: config.generationPrefix },
      },
      _sum: { apiCallCount: true, estimatedCostMicrosUsd: true },
    }),
    db.finalReviewBatch.aggregate({
      where: {
        certificationId: certification.id,
        promptVersion: { startsWith: config.reviewVersion },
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
async function assertBudget(config: Config, reserve: number) {
  const usage = await pipelineUsage(config);
  if (usage.calls >= config.maxApiCalls)
    throw new Error(`PIPELINE_API_LIMIT_REACHED:${slugOf(config)}`);
  if (usage.costMicrosUsd + reserve > config.totalBudgetMicrosUsd)
    throw new Error(`PIPELINE_BUDGET_EXHAUSTED:${slugOf(config)}`);
  return usage;
}

export async function reviewPipeline(config: Config, adminId: string) {
  const slug = slugOf(config);
  await assertBudget(config, 720_000);
  const options = {
    sourcePromptPrefix: `${config.generationPrefix}:${slug}`,
    reviewPromptVersion: `${config.reviewVersion}:${slug}`,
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
  return assertBudget(config, 0);
}

export async function runPipeline(config: Config, adminId: string) {
  const slug = slugOf(config);
  await assertBudget(config, config.initialGeneration.budgetMicrosUsd);
  const batch = await createGenerationBatch({
    adminId,
    certificationSlug: slug,
    plans: buildGenerationPlan(config.categoryTargets, config.difficulties),
    promptVersion: `${config.generationPrefix}:${slug}`,
    ...config.initialGeneration,
  });
  await runPhase20Batch(batch.id);
  return reviewPipeline(config, adminId);
}

export async function supplementPipeline(
  config: Config,
  adminId: string,
  count: number,
) {
  const slug = slugOf(config);
  await assertBudget(config, 450_000);
  const certification = await db.certification.findUniqueOrThrow({
    where: { slug },
    select: { id: true },
  });
  const accepted = await db.finalReviewItem.findMany({
    where: {
      decision: { in: ["ACCEPTED", "ACCEPTED_WITH_NOTES"] },
      question: { certificationId: certification.id },
      batch: { promptVersion: `${config.reviewVersion}:${slug}` },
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
    allocateDeficits(config.categoryTargets, categoryCounts, count),
    allocateDeficits(
      config.difficulties,
      difficultyCounts,
      count,
    ) as readonly (readonly ["EASY" | "MEDIUM" | "HARD", number])[],
  );
  const sequence = await db.questionGenerationBatch.count({
    where: {
      certificationId: certification.id,
      promptVersion: {
        startsWith: `${config.generationPrefix}:${slug}:supplement-v`,
      },
    },
  });
  const batch = await createGenerationBatch({
    adminId,
    certificationSlug: slug,
    plans,
    promptVersion: `${config.generationPrefix}:${slug}:supplement-v${sequence + 1}`,
    maxApiCalls: Math.max(4, plans.length * 3),
    budgetMicrosUsd: Math.min(
      600_000,
      Math.max(300_000, plans.length * 150_000),
    ),
  });
  await runPhase20Batch(batch.id);
  return reviewPipeline(config, adminId);
}
