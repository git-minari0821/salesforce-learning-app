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

export const PHASE34_GENERATION_PREFIX = "phase34-2026-07-v1";
export const PHASE34_REVIEW_VERSION = "phase34-final-review-2026-07-v1";

export const phase34Plans = [
  {
    slug: "salesforce-certified-platform-foundations",
    categoryTargets: [
      ["salesforce-ecosystem", 38],
      ["navigation", 34],
      ["data-model", 30],
      ["reports-dashboards", 18],
    ],
    difficultyTargets: [
      ["EASY", 48],
      ["MEDIUM", 54],
      ["HARD", 18],
    ],
  },
  {
    slug: "salesforce-certified-platform-administrator-ii",
    categoryTargets: [
      ["security-access", 24],
      ["objects-applications", 23],
      ["auditing-monitoring", 12],
      ["cloud-applications", 13],
      ["data-analytics-management", 16],
      ["environment-management-deployment", 8],
      ["process-automation", 24],
    ],
    difficultyTargets: [
      ["EASY", 24],
      ["MEDIUM", 66],
      ["HARD", 30],
    ],
  },
] as const;

export async function ensurePhase34GenerationBatch(
  adminId: string,
  slug: (typeof phase34Plans)[number]["slug"],
) {
  const config = phase34Plans.find((candidate) => candidate.slug === slug);
  if (!config) throw new Error("PHASE34_CERTIFICATION_NOT_SUPPORTED");
  const plans = buildGenerationPlan(
    config.categoryTargets,
    config.difficultyTargets,
  );
  return createGenerationBatch({
    adminId,
    certificationSlug: slug,
    plans,
    promptVersion: `${PHASE34_GENERATION_PREFIX}:${slug}`,
    maxApiCalls: slug === "salesforce-certified-platform-foundations" ? 34 : 80,
    budgetMicrosUsd:
      slug === "salesforce-certified-platform-foundations"
        ? 3_000_000
        : 6_000_000,
  });
}

export async function runPhase34Certification(
  adminId: string,
  slug: (typeof phase34Plans)[number]["slug"],
) {
  const batch = await ensurePhase34GenerationBatch(adminId, slug);
  await runPhase20Batch(batch.id);
  const generated = await getPhase20Batch(batch.id);
  if (generated.acceptedCount < generated.targetCount) return generated;

  await ensurePhase25Batches(adminId, {
    sourcePromptPrefix: `${PHASE34_GENERATION_PREFIX}:${slug}`,
    reviewPromptVersion: `${PHASE34_REVIEW_VERSION}:${slug}`,
    maxApiCalls: 30,
    budgetMicrosUsd: 2_500_000,
  });
  await runPhase25FinalReviews({
    sourcePromptPrefix: `${PHASE34_GENERATION_PREFIX}:${slug}`,
    reviewPromptVersion: `${PHASE34_REVIEW_VERSION}:${slug}`,
    apiLimit: 30,
    budgetMicrosUsd: 2_500_000,
  });
  return getPhase20Batch(batch.id);
}

export async function runPhase34Supplement(
  adminId: string,
  slug: (typeof phase34Plans)[number]["slug"],
  count: number,
) {
  const config = phase34Plans.find((candidate) => candidate.slug === slug);
  if (!config) throw new Error("PHASE34_CERTIFICATION_NOT_SUPPORTED");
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
  const categoryCurrent = new Map<string, number>();
  const difficultyCurrent = new Map<string, number>();
  for (const { question } of accepted) {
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
    config.difficultyTargets,
    difficultyCurrent,
    count,
  ) as readonly (readonly ["EASY" | "MEDIUM" | "HARD", number])[];
  const supplementCount = await db.questionGenerationBatch.count({
    where: {
      certificationId: certification.id,
      promptVersion: {
        startsWith: `${PHASE34_GENERATION_PREFIX}:${slug}:supplement-v`,
      },
    },
  });
  const supplementVersion = `${PHASE34_GENERATION_PREFIX}:${slug}:supplement-v${supplementCount + 1}`;
  const plans = buildGenerationPlan(categoryCounts, difficultyCounts);
  const batch = await createGenerationBatch({
    adminId,
    certificationSlug: slug,
    plans,
    promptVersion: supplementVersion,
    maxApiCalls: plans.length * 2,
    budgetMicrosUsd: plans.length * 150_000,
  });
  await runPhase20Batch(batch.id);
  await ensurePhase25Batches(adminId, {
    sourcePromptPrefix: `${PHASE34_GENERATION_PREFIX}:${slug}`,
    reviewPromptVersion: `${PHASE34_REVIEW_VERSION}:${slug}`,
    maxApiCalls: 30,
    budgetMicrosUsd: 2_500_000,
  });
  await runPhase25FinalReviews({
    sourcePromptPrefix: `${PHASE34_GENERATION_PREFIX}:${slug}`,
    reviewPromptVersion: `${PHASE34_REVIEW_VERSION}:${slug}`,
    apiLimit: 30,
    budgetMicrosUsd: 2_500_000,
  });
  return getPhase34Report();
}

export async function getPhase34Report() {
  const rows = [];
  for (const config of phase34Plans) {
    const certification = await db.certification.findUniqueOrThrow({
      where: { slug: config.slug },
      include: {
        categories: {
          orderBy: { sortOrder: "asc" },
          select: {
            name: true,
            slug: true,
            examWeightPercent: true,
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
    const batches = await db.questionGenerationBatch.findMany({
      where: {
        certificationId: certification.id,
        promptVersion: { startsWith: PHASE34_GENERATION_PREFIX },
      },
      include: { calls: true, units: true },
    });
    const review = await db.finalReviewBatch.findUnique({
      where: {
        certificationId_promptVersion: {
          certificationId: certification.id,
          promptVersion: `${PHASE34_REVIEW_VERSION}:${config.slug}`,
        },
      },
      include: { items: true, calls: true },
    });
    rows.push({
      certification: {
        slug: certification.slug,
        name: certification.name,
        published: certification._count.questions,
        examQuestionCount: certification.examQuestionCount,
        examDurationMinutes: certification.examDurationMinutes,
        passingScorePercent: certification.passingScorePercent,
      },
      categories: certification.categories,
      generation: {
        statuses: batches.map((batch) => ({
          status: batch.status,
          lastErrorCode: batch.lastErrorCode,
        })),
        accepted: batches.reduce((sum, batch) => sum + batch.acceptedCount, 0),
        rejected: batches.reduce((sum, batch) => sum + batch.rejectedCount, 0),
        calls: batches.reduce((sum, batch) => sum + batch.apiCallCount, 0),
        inputTokens: batches.reduce((sum, batch) => sum + batch.inputTokens, 0),
        outputTokens: batches.reduce(
          (sum, batch) => sum + batch.outputTokens,
          0,
        ),
        totalTokens: batches.reduce((sum, batch) => sum + batch.totalTokens, 0),
        costMicrosUsd: batches.reduce(
          (sum, batch) => sum + batch.estimatedCostMicrosUsd,
          0,
        ),
        rejectionReasons: Object.fromEntries(
          batches
            .flatMap((batch) => batch.units)
            .flatMap((unit) => {
              const payload = unit.reviewPayload as
                { reasons?: string[] }[] | null;
              return payload?.flatMap((review) => review.reasons ?? []) ?? [];
            })
            .reduce((counts, reason) => {
              counts.set(reason, (counts.get(reason) ?? 0) + 1);
              return counts;
            }, new Map<string, number>()),
        ),
      },
      finalReview: {
        calls: review?.apiCallCount ?? 0,
        accepted:
          review?.items.filter((item) =>
            ["ACCEPTED", "ACCEPTED_WITH_NOTES"].includes(item.decision ?? ""),
          ).length ?? 0,
        decisions: Object.fromEntries(
          [
            "ACCEPTED",
            "ACCEPTED_WITH_NOTES",
            "NEEDS_REVISION",
            "ON_HOLD",
            "EXCLUDED",
          ].map((decision) => [
            decision,
            review?.items.filter((item) => item.decision === decision).length ??
              0,
          ]),
        ),
        inputTokens: review?.inputTokens ?? 0,
        outputTokens: review?.outputTokens ?? 0,
        totalTokens: review?.totalTokens ?? 0,
        costMicrosUsd: review?.estimatedCostMicrosUsd ?? 0,
      },
    });
  }
  return rows;
}
