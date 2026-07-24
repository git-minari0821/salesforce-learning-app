import { db } from "@/lib/db";
import {
  buildGenerationPlan,
  createGenerationBatch,
  runPhase20Batch,
} from "@/services/phase20-service";
import { phase23Plans } from "@/services/phase23-service";
import {
  ensurePhase25Batches,
  runPhase25FinalReviews,
} from "@/services/phase25-final-review-service";
import { allocateDeficits } from "@/services/phase26-supplement-service";

export const PHASE26_5_GENERATION_PREFIX = "phase26-5-supplement-2026-07-v1";
export const PHASE26_5_REVIEW_VERSION = "phase26-5-final-review-2026-07-v1";

const limits = new Map([
  [
    "salesforce-certified-administrator",
    { requiredInitially: 2, maxGenerated: 4 },
  ],
  [
    "salesforce-certified-platform-app-builder",
    { requiredInitially: 6, maxGenerated: 8 },
  ],
]);

type Difficulty = "EASY" | "MEDIUM" | "HARD";

async function getCurrentQuestions(certificationId: string) {
  const published = await db.question.findMany({
    where: { certificationId, status: "PUBLISHED", deletedAt: null },
    select: {
      category: { select: { slug: true } },
      difficulty: true,
    },
  });
  const candidates = await db.finalReviewItem.findMany({
    where: {
      decision: { in: ["ACCEPTED", "ACCEPTED_WITH_NOTES"] },
      batch: { certificationId },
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
  return [...published, ...candidates.map(({ question }) => question)];
}

async function buildRoundPlan(slug: string, count: number) {
  const config = phase23Plans.find((plan) => plan.slug === slug);
  if (!config) throw new Error("UNKNOWN_CERTIFICATION");
  const certification = await db.certification.findUniqueOrThrow({
    where: { slug },
    select: { id: true, slug: true },
  });
  const current = await getCurrentQuestions(certification.id);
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
    count,
  );
  const difficultyCounts = allocateDeficits(
    [
      ["EASY", 24],
      ["MEDIUM", 72],
      ["HARD", 24],
    ] as const,
    difficultyCurrent,
    count,
  ) as readonly (readonly [Difficulty, number])[];
  return {
    certification,
    plans: buildGenerationPlan(categoryCounts, difficultyCounts),
  };
}

async function projectedCount(certificationId: string) {
  const [published, candidates] = await Promise.all([
    db.question.count({
      where: {
        certificationId,
        status: "PUBLISHED",
        deletedAt: null,
      },
    }),
    db.finalReviewItem.count({
      where: {
        decision: { in: ["ACCEPTED", "ACCEPTED_WITH_NOTES"] },
        batch: { certificationId },
      },
    }),
  ]);
  return published + candidates;
}

async function generatedSoFar(certificationId: string) {
  const aggregate = await db.questionGenerationBatch.aggregate({
    where: {
      certificationId,
      promptVersion: { startsWith: PHASE26_5_GENERATION_PREFIX },
    },
    _sum: { targetCount: true },
  });
  return aggregate._sum.targetCount ?? 0;
}

export async function runPhase26_5(adminId: string) {
  for (let round = 1; round <= 4; round += 1) {
    let createdAny = false;
    for (const [slug, limit] of limits) {
      const certification = await db.certification.findUniqueOrThrow({
        where: { slug },
        select: { id: true },
      });
      const shortage = Math.max(
        0,
        120 - (await projectedCount(certification.id)),
      );
      const used = await generatedSoFar(certification.id);
      const remainingCapacity = limit.maxGenerated - used;
      const count = Math.min(shortage, remainingCapacity);
      if (count <= 0) continue;
      const plan = await buildRoundPlan(slug, count);
      const callLimit = plan.plans.length * 2;
      const batch = await createGenerationBatch({
        adminId,
        certificationSlug: slug,
        plans: plan.plans,
        promptVersion: `${PHASE26_5_GENERATION_PREFIX}:${slug}:round${round}`,
        maxApiCalls: callLimit,
        budgetMicrosUsd: callLimit * 150_000,
      });
      await runPhase20Batch(batch.id);
      createdAny = true;
    }
    if (!createdAny) break;
    await ensurePhase25Batches(adminId, {
      sourcePromptPrefix: PHASE26_5_GENERATION_PREFIX,
      reviewPromptVersion: PHASE26_5_REVIEW_VERSION,
      maxApiCalls: 20,
      budgetMicrosUsd: 1_000_000,
    });
    await runPhase25FinalReviews({
      sourcePromptPrefix: PHASE26_5_GENERATION_PREFIX,
      reviewPromptVersion: PHASE26_5_REVIEW_VERSION,
      apiLimit: 20,
      budgetMicrosUsd: 1_000_000,
    });
    const complete = await Promise.all(
      [...limits.keys()].map(async (slug) => {
        const certification = await db.certification.findUniqueOrThrow({
          where: { slug },
          select: { id: true },
        });
        return (await projectedCount(certification.id)) >= 120;
      }),
    );
    if (complete.every(Boolean)) break;
  }
}
