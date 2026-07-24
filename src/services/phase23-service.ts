import { db } from "@/lib/db";
import {
  buildGenerationPlan,
  createGenerationBatch,
  getPhase20Batch,
  runPhase20Batch,
} from "@/services/phase20-service";

export const PHASE23_PROMPT_VERSION = "phase23-2026-07-v1";

type Difficulty = "EASY" | "MEDIUM" | "HARD";
type CertificationPlan = {
  slug: string;
  publishTarget: number;
  categoryTargets: readonly (readonly [string, number])[];
  maxApiCalls: number;
  budgetMicrosUsd: number;
};

export const phase23Plans: readonly CertificationPlan[] = [
  {
    slug: "salesforce-certified-administrator",
    publishTarget: 120,
    categoryTargets: [
      ["configuration-setup", 18],
      ["object-manager", 18],
      ["sales-marketing", 12],
      ["service-support", 12],
      ["productivity-collaboration", 12],
      ["data-analytics-management", 20],
      ["automation", 18],
      ["agentforce", 10],
    ],
    maxApiCalls: 20,
    budgetMicrosUsd: 1_800_000,
  },
  {
    slug: "salesforce-certified-platform-app-builder",
    publishTarget: 120,
    categoryTargets: [
      ["salesforce-fundamentals", 28],
      ["user-interface", 20],
      ["data-modeling-management", 26],
      ["business-logic-process-automation", 34],
      ["app-deployment", 12],
    ],
    maxApiCalls: 40,
    budgetMicrosUsd: 3_450_000,
  },
  {
    slug: "salesforce-certified-platform-developer-i",
    publishTarget: 120,
    categoryTargets: [
      ["developer-fundamentals", 32],
      ["process-automation-logic", 34],
      ["user-interface", 30],
      ["testing-debugging-deployment", 24],
    ],
    maxApiCalls: 50,
    budgetMicrosUsd: 3_750_000,
  },
] as const;

function allocateDifficulties(count: number) {
  const easy = Math.round(count * 0.2);
  const hard = Math.round(count * 0.2);
  const medium = count - easy - hard;
  return [
    ["EASY", easy],
    ["MEDIUM", medium],
    ["HARD", hard],
  ] as const satisfies readonly (readonly [Difficulty, number])[];
}

export async function buildPhase23Plan(config: CertificationPlan) {
  const certification = await db.certification.findUniqueOrThrow({
    where: { slug: config.slug },
    include: {
      categories: {
        select: {
          slug: true,
          _count: {
            select: {
              questions: {
                where: { status: "PUBLISHED", deletedAt: null },
              },
            },
          },
        },
      },
      _count: {
        select: {
          questions: {
            where: { status: "PUBLISHED", deletedAt: null },
          },
        },
      },
    },
  });
  const publishedByCategory = new Map(
    certification.categories.map((category) => [
      category.slug,
      category._count.questions,
    ]),
  );
  const missing = Math.max(
    0,
    config.publishTarget - certification._count.questions,
  );
  let categoryCounts = config.categoryTargets.map(
    ([slug, target]) =>
      [
        slug,
        Math.max(0, target - (publishedByCategory.get(slug) ?? 0)),
      ] as const,
  );
  const planned = categoryCounts.reduce((sum, [, count]) => sum + count, 0);
  if (planned !== missing) {
    const ordered = [...config.categoryTargets].sort((a, b) => b[1] - a[1]);
    const counts = new Map(categoryCounts);
    let delta = missing - planned;
    for (let index = 0; delta > 0; index++, delta--)
      counts.set(
        ordered[index % ordered.length][0],
        (counts.get(ordered[index % ordered.length][0]) ?? 0) + 1,
      );
    categoryCounts = config.categoryTargets.map(
      ([slug]) => [slug, counts.get(slug) ?? 0] as const,
    );
  }
  return {
    certification,
    missing,
    categoryCounts,
    difficultyCounts: allocateDifficulties(missing),
    batches: buildGenerationPlan(categoryCounts, allocateDifficulties(missing)),
  };
}

export async function createPhase23Batches(adminId: string) {
  const results = [];
  for (const config of phase23Plans) {
    const plan = await buildPhase23Plan(config);
    if (!plan.missing) {
      results.push({ slug: config.slug, batch: null, ...plan });
      continue;
    }
    const batch = await createGenerationBatch({
      adminId,
      certificationSlug: config.slug,
      plans: plan.batches,
      promptVersion: `${PHASE23_PROMPT_VERSION}:${config.slug}`,
      maxApiCalls: config.maxApiCalls,
      budgetMicrosUsd: config.budgetMicrosUsd,
    });
    results.push({ slug: config.slug, batch, ...plan });
  }
  return results;
}

export async function runPhase23Batch(batchId: string) {
  await runPhase20Batch(batchId);
  return getPhase20Batch(batchId);
}

export async function getPhase23Summary() {
  return db.questionGenerationBatch.findMany({
    where: { promptVersion: { startsWith: PHASE23_PROMPT_VERSION } },
    orderBy: { createdAt: "asc" },
    include: {
      certification: { select: { name: true, slug: true } },
      units: { orderBy: { batchNumber: "asc" } },
      calls: { orderBy: { callNumber: "asc" } },
    },
  });
}
