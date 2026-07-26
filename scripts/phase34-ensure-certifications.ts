import "dotenv/config";
import { db } from "../src/lib/db";

const verifiedAt = new Date("2026-07-26T00:00:00.000Z");
const configs = [
  {
    currentSlug: "salesforce-certified-associate",
    slug: "salesforce-certified-platform-foundations",
    name: "Salesforce Certified Platform Foundations",
    japaneseName: "Salesforce 認定 Platform Foundations",
    description:
      "Salesforceエコシステム、ナビゲーション、データモデル、レポートとダッシュボードの基礎を学ぶ資格です。",
    portalCategory: "Associate",
    examDurationMinutes: 70,
    examQuestionCount: 40,
    passingScorePercent: 62,
    officialUrl:
      "https://help.salesforce.com/s/articleView?id=005298979&language=en_US&type=1",
    updateMemo:
      "旧称・検索用alias: Salesforce Certified Associate。公式Exam Guideを2026-07-26に確認。",
    categories: [
      ["salesforce-ecosystem", "Salesforce Ecosystem", 32],
      ["navigation", "Navigation", 28],
      ["data-model", "Data Model", 25],
      ["reports-dashboards", "Reports & Dashboards", 15],
    ],
  },
  {
    currentSlug: "salesforce-certified-advanced-administrator",
    slug: "salesforce-certified-platform-administrator-ii",
    name: "Salesforce Certified Platform Administrator II",
    japaneseName: "Salesforce 認定 Platform Administrator II",
    description:
      "複雑なセキュリティ、データ管理、クラウドアプリケーション、自動化とリリース管理を扱う上級管理者資格です。",
    portalCategory: "Administrator",
    examDurationMinutes: 105,
    examQuestionCount: 60,
    passingScorePercent: 65,
    officialUrl:
      "https://help.salesforce.com/s/articleView?id=005298969&language=en_US&type=1",
    updateMemo:
      "旧称・検索用alias: Salesforce Certified Advanced Administrator / Salesforce 認定 Platform アドミニストレーター上級。前提資格: Salesforce Certified Platform Administrator。公式Exam Guideを2026-07-26に確認。",
    categories: [
      ["security-access", "Security and Access", 20],
      ["objects-applications", "Objects and Applications", 19],
      ["auditing-monitoring", "Auditing and Monitoring", 10],
      ["cloud-applications", "Cloud Applications", 11],
      ["data-analytics-management", "Data and Analytics Management", 13],
      [
        "environment-management-deployment",
        "Environment Management and Deployment",
        7,
      ],
      ["process-automation", "Process Automation", 20],
    ],
  },
] as const;

async function main() {
  for (const config of configs) {
    const existing = await db.certification.findFirst({
      where: { slug: { in: [config.currentSlug, config.slug] } },
      select: { id: true, _count: { select: { questions: true, categories: true } } },
    });
    if (!existing) throw new Error(`CERTIFICATION_NOT_FOUND:${config.currentSlug}`);
    if (existing._count.questions || existing._count.categories)
      throw new Error(`COMING_SOON_RECORD_NOT_EMPTY:${config.currentSlug}`);
    await db.$transaction(async (tx) => {
      await tx.certification.update({
        where: { id: existing.id },
        data: {
          slug: config.slug,
          name: config.name,
          japaneseName: config.japaneseName,
          description: config.description,
          portalCategory: config.portalCategory,
          examDurationMinutes: config.examDurationMinutes,
          examQuestionCount: config.examQuestionCount,
          passingScorePercent: config.passingScorePercent,
          officialUrl: config.officialUrl,
          outlineVerifiedAt: verifiedAt,
          updateMemo: config.updateMemo,
          isPublished: false,
          mockExamEnabled: false,
        },
      });
      for (const [slug, name, examWeightPercent] of config.categories)
        await tx.category.create({
          data: {
            certificationId: existing.id,
            slug,
            name,
            description: `${name}の公式試験範囲に沿った学習カテゴリ`,
            sortOrder: config.categories.findIndex(([value]) => value === slug) + 1,
            examWeightPercent,
            outlineVerifiedAt: verifiedAt,
            isPublished: true,
          },
        });
    });
  }
  console.log(JSON.stringify({ certificationsUpdated: configs.length }));
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "PHASE34_SETUP_FAILED");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
