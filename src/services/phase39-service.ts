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
  PHASE39_GENERATION_PREFIX,
  PHASE39_REVIEW_VERSION,
  phase39Plans,
} from "@/services/phase39-config";

export * from "@/services/phase39-config";

const difficulties = [
  ["EASY", 16],
  ["MEDIUM", 48],
  ["HARD", 16],
] as const;
type Slug = (typeof phase39Plans)[number]["slug"];

async function assertBudget() {
  const certifications = await db.certification.findMany({
    where: { slug: { in: phase39Plans.map(({ slug }) => slug) } },
    select: { id: true },
  });
  const ids = certifications.map(({ id }) => id);
  const [generation, review] = await Promise.all([
    db.questionGenerationBatch.aggregate({
      where: {
        certificationId: { in: ids },
        promptVersion: { startsWith: PHASE39_GENERATION_PREFIX },
      },
      _sum: { estimatedCostMicrosUsd: true },
    }),
    db.finalReviewBatch.aggregate({
      where: {
        certificationId: { in: ids },
        promptVersion: { startsWith: PHASE39_REVIEW_VERSION },
      },
      _sum: { estimatedCostMicrosUsd: true },
    }),
  ]);
  const used =
    (generation._sum.estimatedCostMicrosUsd ?? 0) +
    (review._sum.estimatedCostMicrosUsd ?? 0);
  if (used >= 21_000_000) throw new Error("PHASE39_BUDGET_EXHAUSTED");
  return used;
}

export async function reviewPhase39(adminId: string, slug: Slug) {
  await assertBudget();
  await ensurePhase25Batches(adminId, {
    sourcePromptPrefix: `${PHASE39_GENERATION_PREFIX}:${slug}`,
    reviewPromptVersion: `${PHASE39_REVIEW_VERSION}:${slug}`,
    maxApiCalls: 40,
    budgetMicrosUsd: 2_000_000,
  });
  await runPhase25FinalReviews({
    sourcePromptPrefix: `${PHASE39_GENERATION_PREFIX}:${slug}`,
    reviewPromptVersion: `${PHASE39_REVIEW_VERSION}:${slug}`,
    apiLimit: 40,
    budgetMicrosUsd: 2_000_000,
  });
}

export async function runPhase39(adminId: string, slug: Slug) {
  const config = phase39Plans.find((item) => item.slug === slug);
  if (!config) throw new Error("PHASE39_CERTIFICATION_NOT_SUPPORTED");
  await assertBudget();
  const batch = await createGenerationBatch({
    adminId,
    certificationSlug: slug,
    plans: buildGenerationPlan(config.categories, difficulties),
    promptVersion: `${PHASE39_GENERATION_PREFIX}:${slug}`,
    maxApiCalls: 48,
    budgetMicrosUsd: 4_200_000,
  });
  await runPhase20Batch(batch.id);
  await assertBudget();
  await reviewPhase39(adminId, slug);
}

export async function supplementPhase39(
  adminId: string,
  slug: Slug,
  count: number,
) {
  const config = phase39Plans.find((item) => item.slug === slug);
  if (!config) throw new Error("PHASE39_CERTIFICATION_NOT_SUPPORTED");
  await assertBudget();
  const certification = await db.certification.findUniqueOrThrow({
    where: { slug },
    select: { id: true },
  });
  const accepted = await db.finalReviewItem.findMany({
    where: {
      decision: { in: ["ACCEPTED", "ACCEPTED_WITH_NOTES"] },
      question: { certificationId: certification.id },
      batch: { promptVersion: `${PHASE39_REVIEW_VERSION}:${slug}` },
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
        startsWith: `${PHASE39_GENERATION_PREFIX}:${slug}:supplement-v`,
      },
    },
  });
  const batch = await createGenerationBatch({
    adminId,
    certificationSlug: slug,
    plans,
    promptVersion: `${PHASE39_GENERATION_PREFIX}:${slug}:supplement-v${sequence + 1}`,
    maxApiCalls: Math.max(4, plans.length * 3),
    budgetMicrosUsd: Math.min(
      600_000,
      Math.max(250_000, plans.length * 150_000),
    ),
  });
  await runPhase20Batch(batch.id);
  await assertBudget();
  await reviewPhase39(adminId, slug);
}
