/**
 * ベンダー資格: AIレビュー合格（品質スコア87以上・最終レビュー ACCEPTED 系）の問題から
 * 出題分野ごとの目標数を選んで公開し、模試を有効化してベンダーを表示する。
 * 公開はオーナー承認後にだけ実行する。
 *
 * 実行: npx tsx scripts/vendor-cert-publish.ts <certification-slug>
 */
import "dotenv/config";
import type { FinalReviewDecision } from "../src/generated/prisma/client";
import { db } from "../src/lib/db";
import { getCertificationPipelineConfig } from "../src/services/certification-pipeline-configs";

async function main() {
  const pipeline = getCertificationPipelineConfig(process.argv[2] ?? "");
  const slug = pipeline.certification.slug;
  const plan = { categories: pipeline.categoryTargets };
  const actor = await db.user.findFirstOrThrow({
    where: { role: "ADMIN", isActive: true },
    orderBy: { lastLoginAt: "desc" },
    select: { id: true },
  });
  const fixed: Array<{
    id: string;
    version: number;
    finalReview: { decision: FinalReviewDecision | null } | null;
  }> = [];
  for (const [categorySlug, target] of plan.categories) {
    const selected = await db.question.findMany({
      where: {
        certification: { slug },
        category: { slug: categorySlug },
        status: "DRAFT",
        deletedAt: null,
        generationSource: "AI",
        aiQualityReviewStatus: "PASSED",
        qualityScore: { gte: 87 },
        finalReview: {
          decision: { in: ["ACCEPTED", "ACCEPTED_WITH_NOTES"] },
          batch: { promptVersion: `${pipeline.reviewVersion}:${slug}` },
        },
      },
      orderBy: [{ qualityScore: "desc" }, { id: "asc" }],
      take: target,
      select: {
        id: true,
        version: true,
        finalReview: { select: { decision: true } },
      },
    });
    if (selected.length !== target)
      throw new Error(
        `CATEGORY_TARGET_SHORTFALL:${categorySlug}:${selected.length}/${target}`,
      );
    fixed.push(...selected);
  }
  if (fixed.length !== pipeline.target)
    throw new Error("TARGET_COUNT_MISMATCH");
  const result = await db.$transaction(
    async (tx) => {
      const questions = await tx.question.findMany({
        where: { id: { in: fixed.map(({ id }) => id) } },
        select: {
          id: true,
          version: true,
          status: true,
          deletedAt: true,
          generationSource: true,
          aiQualityReviewStatus: true,
          qualityScore: true,
          verifiedAt: true,
          reviewedAt: true,
          isMockExamEligible: true,
          certification: { select: { id: true, slug: true } },
          finalReview: {
            select: {
              decision: true,
              batch: { select: { promptVersion: true } },
            },
          },
        },
      });
      if (questions.length !== pipeline.target)
        throw new Error("TARGET_MISSING");
      const now = new Date();
      for (const question of questions) {
        const snapshot = fixed.find(({ id }) => id === question.id);
        if (
          !snapshot ||
          question.certification.slug !== slug ||
          question.status !== "DRAFT" ||
          question.deletedAt ||
          question.generationSource !== "AI" ||
          question.aiQualityReviewStatus !== "PASSED" ||
          (question.qualityScore ?? 0) < 87 ||
          question.version !== snapshot.version ||
          question.verifiedAt ||
          question.reviewedAt ||
          question.isMockExamEligible ||
          !["ACCEPTED", "ACCEPTED_WITH_NOTES"].includes(
            question.finalReview?.decision ?? "",
          ) ||
          question.finalReview?.batch.promptVersion !==
            `${pipeline.reviewVersion}:${slug}`
        )
          throw new Error(`PRECONDITION_FAILED:${question.id}`);
      }
      for (const question of questions) {
        const snapshot = fixed.find(({ id }) => id === question.id)!;
        const updated = await tx.question.updateMany({
          where: {
            id: question.id,
            version: snapshot.version,
            status: "DRAFT",
            deletedAt: null,
          },
          data: {
            status: "PUBLISHED",
            verifiedAt: now,
            reviewedAt: now,
            reviewedById: actor.id,
            isMockExamEligible: true,
            version: { increment: 1 },
          },
        });
        if (updated.count !== 1)
          throw new Error(`VERSION_CONFLICT:${question.id}`);
        await tx.questionPublicationAudit.create({
          data: {
            actorUserId: actor.id,
            questionId: question.id,
            actionType: "PUBLISHED_FOR_MOCK_EXAM",
            previousStatus: "DRAFT",
            newStatus: "PUBLISHED",
            previousVerifiedAt: null,
            newVerifiedAt: now,
            previousIsMockExamEligible: false,
            newIsMockExamEligible: true,
            finalReviewDecision: snapshot.finalReview!.decision,
            reviewedAt: now,
          },
        });
      }
      await tx.certification.update({
        where: { id: questions[0].certification.id },
        data: {
          isPublished: true,
          mockExamEnabled: true,
          availabilityStatus: "AVAILABLE",
        },
      });
      // ベンダーを公開する（資格一覧のベンダー選択に表示される）。
      await tx.vendor.update({
        where: { id: pipeline.vendor.id },
        data: { isVisible: true },
      });
      return { published: questions.length, audits: questions.length };
    },
    { isolationLevel: "Serializable", timeout: 120_000 },
  );
  console.log(JSON.stringify(result));
}
main()
  .catch((error) => {
    console.error(
      error instanceof Error ? error.message : "VENDOR_CERT_PUBLISH_FAILED",
    );
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
