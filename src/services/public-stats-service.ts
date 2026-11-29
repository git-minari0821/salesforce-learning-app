import { unstable_cache } from "next/cache";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";

export const PUBLIC_STATS_REVALIDATE_SECONDS = 1_800;
export const PUBLIC_STATS_FALLBACK = {
  publishedCertificationCount: 21,
  publishedQuestionCount: 2_040,
  mockExamEnabledCertificationCount: 21,
  lastUpdatedAt: null,
} as const;

export type PublicLearningStats = {
  publishedCertificationCount: number;
  publishedQuestionCount: number;
  mockExamEnabledCertificationCount: number;
  lastUpdatedAt: string | null;
};

type PublicCertificationStatsRow = {
  mockExamEnabled: boolean;
  examQuestionCount: number | null;
  updatedAt: Date;
  publishedQuestionCount: number;
  mockEligibleQuestionCount: number;
};

export function computePublicLearningStats(
  rows: PublicCertificationStatsRow[],
  questionUpdatedAt: Date | null,
): PublicLearningStats {
  const latestCertificationUpdate = rows.reduce<Date | null>(
    (latest, row) =>
      !latest || row.updatedAt > latest ? row.updatedAt : latest,
    null,
  );
  const lastUpdatedAt =
    questionUpdatedAt &&
    (!latestCertificationUpdate ||
      questionUpdatedAt > latestCertificationUpdate)
      ? questionUpdatedAt
      : latestCertificationUpdate;

  return {
    publishedCertificationCount: rows.length,
    publishedQuestionCount: rows.reduce(
      (sum, row) => sum + row.publishedQuestionCount,
      0,
    ),
    mockExamEnabledCertificationCount: rows.filter(
      (row) =>
        row.mockExamEnabled &&
        row.examQuestionCount !== null &&
        row.mockEligibleQuestionCount >= row.examQuestionCount,
    ).length,
    lastUpdatedAt: lastUpdatedAt?.toISOString() ?? null,
  };
}

export function formatPublicCount(value: number) {
  return new Intl.NumberFormat("ja-JP").format(value);
}

async function loadPublicLearningStats(): Promise<PublicLearningStats> {
  const certificationWhere = {
    isPublished: true,
    isVisible: true,
    AND: [
      {
        OR: [
          { availabilityStatus: "CURRENT" },
          { availabilityStatus: "AVAILABLE" },
        ],
      },
      {
        OR: [{ retirementStatus: null }, { retirementStatus: "ACTIVE" }],
      },
    ],
  } satisfies Prisma.CertificationWhereInput;
  const [certifications, latestQuestion] = await Promise.all([
    db.certification.findMany({
      where: certificationWhere,
      select: {
        mockExamEnabled: true,
        examQuestionCount: true,
        updatedAt: true,
        _count: {
          select: {
            questions: {
              where: { status: "PUBLISHED", deletedAt: null },
            },
          },
        },
        questions: {
          where: {
            status: "PUBLISHED",
            deletedAt: null,
            isMockExamEligible: true,
            verifiedAt: { not: null },
          },
          select: { id: true },
        },
      },
    }),
    db.question.findFirst({
      where: {
        status: "PUBLISHED",
        deletedAt: null,
        certification: certificationWhere,
      },
      orderBy: { updatedAt: "desc" },
      select: { updatedAt: true },
    }),
  ]);

  return computePublicLearningStats(
    certifications.map((certification) => ({
      mockExamEnabled: certification.mockExamEnabled,
      examQuestionCount: certification.examQuestionCount,
      updatedAt: certification.updatedAt,
      publishedQuestionCount: certification._count.questions,
      mockEligibleQuestionCount: certification.questions.length,
    })),
    latestQuestion?.updatedAt ?? null,
  );
}

const getCachedPublicLearningStats = unstable_cache(
  loadPublicLearningStats,
  ["public-learning-stats-v1"],
  {
    revalidate: PUBLIC_STATS_REVALIDATE_SECONDS,
    tags: ["public-learning-stats"],
  },
);

export async function getPublicLearningStats(): Promise<PublicLearningStats> {
  try {
    return await getCachedPublicLearningStats();
  } catch (error) {
    // LPはフォールバックで表示を継続するが、DB停止（Supabase pause等）を見逃さないよう記録する。
    console.error("[public-stats] falling back to static stats", {
      error: error instanceof Error ? error.name : "unknown",
    });
    return { ...PUBLIC_STATS_FALLBACK };
  }
}
