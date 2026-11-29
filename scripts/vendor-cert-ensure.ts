/**
 * ベンダー資格を登録する（OpenAI API は呼ばない）。
 *
 * - ベンダーが未登録なら isVisible=false で作る（公開スクリプトで表示する）。
 * - 資格は isPublished=false / availabilityStatus=PREPARING で作る。
 * - 何度実行しても同じ状態になる。問題が既にある資格は上書きしない。
 *
 * 実行: npx tsx scripts/vendor-cert-ensure.ts <certification-slug>
 */
import "dotenv/config";
import { db } from "../src/lib/db";
import { getCertificationPipelineConfig } from "../src/services/certification-pipeline-configs";

async function main() {
  const pipeline = getCertificationPipelineConfig(process.argv[2] ?? "");
  const { vendor, certification: config, outlineVerifiedAt } = pipeline;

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
    outlineVerifiedAt,
    releaseName: config.releaseName,
    difficultyLevel: config.difficultyLevel,
    recommendedStudyHoursMin: config.recommendedStudyHoursMin,
    recommendedStudyHoursMax: config.recommendedStudyHoursMax,
    prerequisiteText: config.prerequisiteText,
    updateMemo: config.updateMemo,
    isVisible: true,
    availabilityStatus: "PREPARING",
    isPublished: false,
    mockExamEnabled: false,
  };

  const result = await db.$transaction(async (tx) => {
    const certification = existing
      ? await tx.certification.update({ where: { id: existing.id }, data })
      : await tx.certification.create({
          data: { ...data, slug: config.slug, sortOrder: config.sortOrder },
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
          description: `${name} official exam domain`,
          sortOrder: index + 1,
          examWeightPercent: weight,
          outlineVerifiedAt,
          isPublished: true,
        },
      });
      createdCategories += 1;
    }
    return { certificationId: certification.id, createdCategories };
  });
  console.log(
    JSON.stringify({ vendor: vendor.slug, slug: config.slug, ...result }),
  );
}

main()
  .catch((error) => {
    console.error(
      error instanceof Error ? error.message : "VENDOR_CERT_ENSURE_FAILED",
    );
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
