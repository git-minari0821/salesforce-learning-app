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
  PHASE36_GENERATION_PREFIX,
  PHASE36_REVIEW_VERSION,
  phase36Plans,
} from "@/services/phase36-config";

export { PHASE36_GENERATION_PREFIX, PHASE36_REVIEW_VERSION, phase36Plans };
const difficulties = [
  ["EASY", 24],
  ["MEDIUM", 72],
  ["HARD", 24],
] as const;
type Slug = (typeof phase36Plans)[number]["slug"];

async function review(adminId: string, slug: Slug) {
  await ensurePhase25Batches(adminId, {
    sourcePromptPrefix: `${PHASE36_GENERATION_PREFIX}:${slug}`,
    reviewPromptVersion: `${PHASE36_REVIEW_VERSION}:${slug}`,
    maxApiCalls: 30,
    budgetMicrosUsd: 2_500_000,
  });
  await runPhase25FinalReviews({
    sourcePromptPrefix: `${PHASE36_GENERATION_PREFIX}:${slug}`,
    reviewPromptVersion: `${PHASE36_REVIEW_VERSION}:${slug}`,
    apiLimit: 30,
    budgetMicrosUsd: 2_500_000,
  });
}
export async function runPhase36(adminId: string, slug: Slug) {
  const config = phase36Plans.find((x) => x.slug === slug);
  if (!config) throw new Error("PHASE36_CERTIFICATION_NOT_SUPPORTED");
  const batch = await createGenerationBatch({
    adminId,
    certificationSlug: slug,
    plans: buildGenerationPlan(config.categories, difficulties),
    promptVersion: `${PHASE36_GENERATION_PREFIX}:${slug}`,
    maxApiCalls: 70,
    budgetMicrosUsd: 7_500_000,
  });
  await runPhase20Batch(batch.id);
  await review(adminId, slug);
}
export async function supplementPhase36(
  adminId: string,
  slug: Slug,
  count: number,
) {
  const config = phase36Plans.find((x) => x.slug === slug);
  if (!config) throw new Error("PHASE36_CERTIFICATION_NOT_SUPPORTED");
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
  const cm = new Map<string, number>(),
    dm = new Map<string, number>();
  for (const { question } of accepted) {
    cm.set(question.category.slug, (cm.get(question.category.slug) ?? 0) + 1);
    dm.set(question.difficulty, (dm.get(question.difficulty) ?? 0) + 1);
  }
  const cats = allocateDeficits(config.categories, cm, count);
  const diffs = allocateDeficits(
    difficulties,
    dm,
    count,
  ) as readonly (readonly ["EASY" | "MEDIUM" | "HARD", number])[];
  const seq = await db.questionGenerationBatch.count({
    where: {
      certificationId: certification.id,
      promptVersion: {
        startsWith: `${PHASE36_GENERATION_PREFIX}:${slug}:supplement-v`,
      },
    },
  });
  const plans = buildGenerationPlan(cats, diffs);
  const batch = await createGenerationBatch({
    adminId,
    certificationSlug: slug,
    plans,
    promptVersion: `${PHASE36_GENERATION_PREFIX}:${slug}:supplement-v${seq + 1}`,
    maxApiCalls: Math.max(4, plans.length * 3),
    budgetMicrosUsd: Math.max(500_000, plans.length * 250_000),
  });
  await runPhase20Batch(batch.id);
  await review(adminId, slug);
}
