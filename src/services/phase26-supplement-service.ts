import { db } from "@/lib/db";
import {
  buildGenerationPlan,
  createGenerationBatch,
  getPhase20Batch,
  runPhase20Batch,
} from "@/services/phase20-service";
import { phase23Plans } from "@/services/phase23-service";
import {
  ensurePhase25Batches,
  runPhase25FinalReviews,
} from "@/services/phase25-final-review-service";

export const PHASE26_GENERATION_PREFIX = "phase26-supplement-2026-07-v1";
export const PHASE26_REVIEW_VERSION = "phase26-final-review-2026-07-v1";

const shortages = new Map([
  ["salesforce-certified-administrator", 5],
  ["salesforce-certified-platform-app-builder", 18],
  ["salesforce-certified-platform-developer-i", 11],
]);

type Difficulty = "EASY" | "MEDIUM" | "HARD";

export function allocateDeficits(
  targets: readonly (readonly [string, number])[],
  current: Map<string, number>,
  required: number,
) {
  const result = new Map(
    targets.map(([key, target]) => [
      key,
      Math.max(0, target - (current.get(key) ?? 0)),
    ]),
  );
  while (
    [...result.values()].reduce((sum, count) => sum + count, 0) > required
  ) {
    const smallest = [...result]
      .filter(([, count]) => count > 0)
      .sort((left, right) => left[1] - right[1])[0];
    if (!smallest) break;
    result.set(smallest[0], smallest[1] - 1);
  }
  while (
    [...result.values()].reduce((sum, count) => sum + count, 0) < required
  ) {
    const largestGap = targets
      .map(
        ([key, target]) =>
          [
            key,
            target - (current.get(key) ?? 0) - (result.get(key) ?? 0),
          ] as const,
      )
      .sort((left, right) => right[1] - left[1])[0];
    result.set(largestGap[0], (result.get(largestGap[0]) ?? 0) + 1);
  }
  return targets.map(([key]) => [key, result.get(key) ?? 0] as const);
}

export async function buildPhase26Plans() {
  const results = [];
  for (const config of phase23Plans) {
    const required = shortages.get(config.slug) ?? 0;
    const certification = await db.certification.findUniqueOrThrow({
      where: { slug: config.slug },
      select: { id: true, slug: true },
    });
    const acceptedItems = await db.finalReviewItem.findMany({
      where: {
        decision: { in: ["ACCEPTED", "ACCEPTED_WITH_NOTES"] },
        batch: {
          promptVersion: "phase25-final-review-2026-07-v1",
          certificationId: certification.id,
        },
      },
      select: {
        question: {
          select: {
            category: { select: { slug: true } },
            difficulty: true,
          },
        },
      },
    });
    const published = await db.question.findMany({
      where: {
        certificationId: certification.id,
        status: "PUBLISHED",
        deletedAt: null,
      },
      select: {
        category: { select: { slug: true } },
        difficulty: true,
      },
    });
    const current = [
      ...published,
      ...acceptedItems.map(({ question }) => question),
    ];
    const categoryCurrent = new Map<string, number>();
    const difficultyCurrent = new Map<string, number>();
    for (const question of current) {
      categoryCurrent.set(
        question.category.slug,
        (categoryCurrent.get(question.category.slug) ?? 0) + 1,
      );
      difficultyCurrent.set(
        question.difficulty,
        (difficultyCurrent.get(question.difficulty) ?? 0) + 1,
      );
    }
    const categoryCounts = allocateDeficits(
      config.categoryTargets,
      categoryCurrent,
      required,
    );
    const difficultyTargets = [
      ["EASY", 24],
      ["MEDIUM", 72],
      ["HARD", 24],
    ] as const;
    const difficultyCounts = allocateDeficits(
      difficultyTargets,
      difficultyCurrent,
      required,
    ) as readonly (readonly [Difficulty, number])[];
    results.push({
      certification,
      required,
      categoryCounts,
      difficultyCounts,
      plans: buildGenerationPlan(categoryCounts, difficultyCounts),
    });
  }
  return results;
}

export async function ensurePhase26GenerationBatches(adminId: string) {
  const plans = await buildPhase26Plans();
  const batches = [];
  for (const plan of plans) {
    const callLimit = plan.plans.length * 2;
    const batch = await createGenerationBatch({
      adminId,
      certificationSlug: plan.certification.slug,
      plans: plan.plans,
      promptVersion: `${PHASE26_GENERATION_PREFIX}:${plan.certification.slug}`,
      maxApiCalls: callLimit,
      budgetMicrosUsd: callLimit * 150_000,
    });
    batches.push({ ...plan, batch });
  }
  return batches;
}

export async function runPhase26(adminId: string) {
  const batches = await ensurePhase26GenerationBatches(adminId);
  for (const { batch } of batches) await runPhase20Batch(batch.id);
  await ensurePhase25Batches(adminId, {
    sourcePromptPrefix: PHASE26_GENERATION_PREFIX,
    reviewPromptVersion: PHASE26_REVIEW_VERSION,
    maxApiCalls: 50,
    budgetMicrosUsd: 2_000_000,
  });
  await runPhase25FinalReviews({
    sourcePromptPrefix: PHASE26_GENERATION_PREFIX,
    reviewPromptVersion: PHASE26_REVIEW_VERSION,
    apiLimit: 50,
    budgetMicrosUsd: 2_000_000,
  });
  return Promise.all(batches.map(({ batch }) => getPhase20Batch(batch.id)));
}
