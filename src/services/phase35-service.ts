import { db } from "@/lib/db";
import {
  buildGenerationPlan,
  createGenerationBatch,
  getPhase20Batch,
  runPhase20Batch,
} from "@/services/phase20-service";
import {
  ensurePhase25Batches,
  runPhase25FinalReviews,
} from "@/services/phase25-final-review-service";
import { allocateDeficits } from "@/services/phase26-supplement-service";

export const PHASE35_GENERATION_PREFIX = "phase35-summer26-v1";
export const PHASE35_REVIEW_VERSION = "phase35-final-review-summer26-v1";

export const phase35Plans = [
  {
    slug: "salesforce-certified-platform-developer-ii",
    categoryTargets: [
      ["advanced-developer-fundamentals", 18],
      ["process-automation-logic-integration", 32],
      ["user-interface", 24],
      ["testing-debugging-deployment", 24],
      ["performance", 22],
    ],
    difficultyTargets: [
      ["EASY", 18],
      ["MEDIUM", 66],
      ["HARD", 36],
    ],
  },
  {
    slug: "salesforce-certified-javascript-developer-i",
    categoryTargets: [
      ["variables-types-collections", 28],
      ["objects-functions-classes", 30],
      ["browsers-events", 20],
      ["debugging-error-handling", 8],
      ["asynchronous-programming", 16],
      ["server-side-javascript", 10],
      ["testing", 8],
    ],
    difficultyTargets: [
      ["EASY", 24],
      ["MEDIUM", 72],
      ["HARD", 24],
    ],
  },
] as const;

type Slug = (typeof phase35Plans)[number]["slug"];

export async function runPhase35Certification(adminId: string, slug: Slug) {
  const config = phase35Plans.find((item) => item.slug === slug);
  if (!config) throw new Error("PHASE35_CERTIFICATION_NOT_SUPPORTED");
  const plans = buildGenerationPlan(
    config.categoryTargets,
    config.difficultyTargets,
  );
  const batch = await createGenerationBatch({
    adminId,
    certificationSlug: slug,
    plans,
    promptVersion: `${PHASE35_GENERATION_PREFIX}:${slug}`,
    maxApiCalls: 90,
    budgetMicrosUsd: 8_000_000,
  });
  await runPhase20Batch(batch.id);
  const generated = await getPhase20Batch(batch.id);
  await ensurePhase25Batches(adminId, {
    sourcePromptPrefix: `${PHASE35_GENERATION_PREFIX}:${slug}`,
    reviewPromptVersion: `${PHASE35_REVIEW_VERSION}:${slug}`,
    maxApiCalls: 40,
    budgetMicrosUsd: 3_500_000,
  });
  await runPhase25FinalReviews({
    sourcePromptPrefix: `${PHASE35_GENERATION_PREFIX}:${slug}`,
    reviewPromptVersion: `${PHASE35_REVIEW_VERSION}:${slug}`,
    apiLimit: 40,
    budgetMicrosUsd: 3_500_000,
  });
  return generated;
}

export async function runPhase35Supplement(
  adminId: string,
  slug: Slug,
  count: number,
) {
  const config = phase35Plans.find((item) => item.slug === slug);
  if (!config) throw new Error("PHASE35_CERTIFICATION_NOT_SUPPORTED");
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
  const difficulties = new Map<string, number>();
  for (const { question } of accepted) {
    categories.set(
      question.category.slug,
      (categories.get(question.category.slug) ?? 0) + 1,
    );
    difficulties.set(
      question.difficulty,
      (difficulties.get(question.difficulty) ?? 0) + 1,
    );
  }
  const categoryCounts = allocateDeficits(
    config.categoryTargets,
    categories,
    count,
  );
  const difficultyCounts = allocateDeficits(
    config.difficultyTargets,
    difficulties,
    count,
  ) as readonly (readonly ["EASY" | "MEDIUM" | "HARD", number])[];
  const sequence = await db.questionGenerationBatch.count({
    where: {
      certificationId: certification.id,
      promptVersion: {
        startsWith: `${PHASE35_GENERATION_PREFIX}:${slug}:supplement-v`,
      },
    },
  });
  const plans = buildGenerationPlan(categoryCounts, difficultyCounts);
  const batch = await createGenerationBatch({
    adminId,
    certificationSlug: slug,
    plans,
    promptVersion: `${PHASE35_GENERATION_PREFIX}:${slug}:supplement-v${sequence + 1}`,
    maxApiCalls: Math.max(4, plans.length * 3),
    budgetMicrosUsd: Math.max(500_000, plans.length * 250_000),
  });
  await runPhase20Batch(batch.id);
  await ensurePhase25Batches(adminId, {
    sourcePromptPrefix: `${PHASE35_GENERATION_PREFIX}:${slug}`,
    reviewPromptVersion: `${PHASE35_REVIEW_VERSION}:${slug}`,
    maxApiCalls: 40,
    budgetMicrosUsd: 3_500_000,
  });
  await runPhase25FinalReviews({
    sourcePromptPrefix: `${PHASE35_GENERATION_PREFIX}:${slug}`,
    reviewPromptVersion: `${PHASE35_REVIEW_VERSION}:${slug}`,
    apiLimit: 40,
    budgetMicrosUsd: 3_500_000,
  });
}
