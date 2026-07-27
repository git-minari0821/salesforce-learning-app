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
  PHASE37_GENERATION_PREFIX,
  PHASE37_REVIEW_VERSION,
  phase37Plans,
} from "@/services/phase37-config";

export { PHASE37_GENERATION_PREFIX, PHASE37_REVIEW_VERSION, phase37Plans };

const difficulties = [
  ["EASY", 24],
  ["MEDIUM", 72],
  ["HARD", 24],
] as const;
type Slug = (typeof phase37Plans)[number]["slug"];

async function review(adminId: string, slug: Slug) {
  await ensurePhase25Batches(adminId, {
    sourcePromptPrefix: `${PHASE37_GENERATION_PREFIX}:${slug}`,
    reviewPromptVersion: `${PHASE37_REVIEW_VERSION}:${slug}`,
    maxApiCalls: 30,
    budgetMicrosUsd: 2_500_000,
  });
  await runPhase25FinalReviews({
    sourcePromptPrefix: `${PHASE37_GENERATION_PREFIX}:${slug}`,
    reviewPromptVersion: `${PHASE37_REVIEW_VERSION}:${slug}`,
    apiLimit: 30,
    budgetMicrosUsd: 2_500_000,
  });
}

export async function runPhase37(adminId: string, slug: Slug) {
  const config = phase37Plans.find((item) => item.slug === slug);
  if (!config) throw new Error("PHASE37_CERTIFICATION_NOT_SUPPORTED");
  const batch = await createGenerationBatch({
    adminId,
    certificationSlug: slug,
    plans: buildGenerationPlan(config.categories, difficulties),
    promptVersion: `${PHASE37_GENERATION_PREFIX}:${slug}`,
    maxApiCalls: 70,
    budgetMicrosUsd: 7_500_000,
  });
  await runPhase20Batch(batch.id);
  await review(adminId, slug);
}

export async function supplementPhase37(
  adminId: string,
  slug: Slug,
  count: number,
) {
  const config = phase37Plans.find((item) => item.slug === slug);
  if (!config) throw new Error("PHASE37_CERTIFICATION_NOT_SUPPORTED");
  const certification = await db.certification.findUniqueOrThrow({
    where: { slug },
    select: { id: true },
  });
  const accepted = await db.finalReviewItem.findMany({
    where: {
      decision: { in: ["ACCEPTED", "ACCEPTED_WITH_NOTES"] },
      question: { certificationId: certification.id },
    },
    select: {
      question: {
        select: { category: { select: { slug: true } }, difficulty: true },
      },
    },
  });
  const categories = new Map<string, number>();
  const difficultyCounts = new Map<string, number>();
  for (const { question } of accepted) {
    categories.set(
      question.category.slug,
      (categories.get(question.category.slug) ?? 0) + 1,
    );
    difficultyCounts.set(
      question.difficulty,
      (difficultyCounts.get(question.difficulty) ?? 0) + 1,
    );
  }
  const categoryPlan = allocateDeficits(config.categories, categories, count);
  const difficultyPlan = allocateDeficits(
    difficulties,
    difficultyCounts,
    count,
  ) as readonly (readonly ["EASY" | "MEDIUM" | "HARD", number])[];
  const sequence = await db.questionGenerationBatch.count({
    where: {
      certificationId: certification.id,
      promptVersion: {
        startsWith: `${PHASE37_GENERATION_PREFIX}:${slug}:supplement-v`,
      },
    },
  });
  const plans = buildGenerationPlan(categoryPlan, difficultyPlan);
  const batch = await createGenerationBatch({
    adminId,
    certificationSlug: slug,
    plans,
    promptVersion: `${PHASE37_GENERATION_PREFIX}:${slug}:supplement-v${sequence + 1}`,
    maxApiCalls: Math.max(4, plans.length * 3),
    budgetMicrosUsd: Math.max(500_000, plans.length * 250_000),
  });
  await runPhase20Batch(batch.id);
  await review(adminId, slug);
}
