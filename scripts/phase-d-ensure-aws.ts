/**
 * Phase D: AWS ベンダーと CLF-C02 を登録する（OpenAI API は呼ばない）。
 *
 * - AWS ベンダーは公開前のため isVisible=false で作る（ポータルに出さない）。
 * - 資格は isPublished=false / availabilityStatus=PREPARING で作る。
 * - 何度実行しても同じ状態になる（問題が既にある場合は資格情報を上書きしない）。
 *
 * 実行: npx tsx scripts/phase-d-ensure-aws.ts
 */
import "dotenv/config";
import { db } from "../src/lib/db";
import {
  PHASE_D_CERTIFICATION as config,
  PHASE_D_OUTLINE_VERIFIED_AT as verifiedAt,
  PHASE_D_VENDOR as vendor,
} from "../src/services/phase-d-config";

async function main() {
  await db.vendor.upsert({
    where: { id: vendor.id },
    create: { ...vendor, isVisible: false },
    update: {
      slug: vendor.slug,
      name: vendor.name,
      sortOrder: vendor.sortOrder,
    },
  });

  const existing = await db.certification.findUnique({
    where: { slug: config.slug },
    include: {
      categories: { select: { slug: true } },
      _count: { select: { questions: true } },
    },
  });
  if (existing && existing._count.questions > 0)
    throw new Error(`EXISTING_QUESTIONS:${config.slug}`);

  const data = {
    vendorId: vendor.id,
    name: config.name,
    japaneseName: config.japaneseName,
    portalCategory: config.portalCategory,
    description: config.description,
    examDurationMinutes: config.examDurationMinutes,
    examQuestionCount: config.examQuestionCount,
    passingScorePercent: config.passingScorePercent,
    officialUrl: config.officialUrl,
    trailheadUrl: null,
    outlineVerifiedAt: verifiedAt,
    releaseName: config.releaseName,
    difficultyLevel: config.difficultyLevel,
    recommendedStudyHoursMin: config.recommendedStudyHoursMin,
    recommendedStudyHoursMax: config.recommendedStudyHoursMax,
    prerequisiteText: config.prerequisiteText,
    updateMemo: `AWS公式の認定ページとExam Guide（${config.examGuideUrl}）を2026-11-29に確認。本試験は65問（採点対象50＋採点対象外15）・90分・合格700/1000。`,
    isVisible: true,
    availabilityStatus: "PREPARING",
    isPublished: false,
    mockExamEnabled: false,
  };

  const result = await db.$transaction(async (tx) => {
    const certification = existing
      ? await tx.certification.update({ where: { id: existing.id }, data })
      : await tx.certification.create({
          data: { ...data, slug: config.slug, sortOrder: 10 },
        });
    let createdCategories = 0;
    for (const [index, [slug, name, weight]] of config.categories.entries()) {
      if (existing?.categories.some((category) => category.slug === slug))
        continue;
      await tx.category.create({
        data: {
          certificationId: certification.id,
          slug,
          name,
          description: `${name} official exam domain (CLF-C02)`,
          sortOrder: index + 1,
          examWeightPercent: weight,
          outlineVerifiedAt: verifiedAt,
          isPublished: true,
        },
      });
      createdCategories += 1;
    }
    return { certificationId: certification.id, createdCategories };
  });
  console.log(JSON.stringify({ vendor: vendor.slug, ...result }));
}

main()
  .catch((error) => {
    console.error(
      error instanceof Error ? error.message : "PHASE_D_ENSURE_FAILED",
    );
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
