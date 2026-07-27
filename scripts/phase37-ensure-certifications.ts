import "dotenv/config";

import { db } from "../src/lib/db";

const verifiedAt = new Date("2026-07-27T00:00:00.000Z");
const configs = [
  {
    slug: "salesforce-certified-agentforce-specialist",
    name: "Salesforce Certified Agentforce Specialist",
    japaneseName: "Salesforce 認定 Agentforce Specialist",
    description:
      "Agentforceのエージェント、プロンプト、Data 360によるグラウンディング、テスト、展開、ガバナンスを学びます。",
    category: "AI",
    passing: 72,
    release: "Spring '26",
    difficulty: 3,
    hours: [60, 90],
    prerequisite: "なし（Platform Administrator / App Builderを推奨）",
    officialUrl:
      "https://help.salesforce.com/s/articleView?id=005298924&language=en_US&type=1",
    trailheadUrl:
      "https://trailhead.salesforce.com/credentials/agentforcespecialist",
    categories: [
      ["prompt-engineering", "Prompt Engineering", 20],
      ["data-360-fundamentals", "Data 360 Fundamentals", 20],
      ["ai-agents", "AI Agents", 35],
      [
        "testing-deployment-maintenance",
        "Testing, Deployment, and Maintenance",
        10,
      ],
      ["governance-observability", "Governance and Observability", 10],
      ["multi-agent-orchestration", "Multi-Agent Orchestration", 5],
    ],
  },
  {
    slug: "salesforce-certified-data-architect",
    name: "Salesforce Certified Platform Data Architect",
    japaneseName: "Salesforce 認定 Platform Data Architect",
    description:
      "エンタープライズデータモデル、MDM、ガバナンス、大規模データ、移行を設計するアーキテクト資格です。",
    category: "Architect",
    passing: 58,
    release: "Spring '23",
    difficulty: 5,
    hours: [120, 180],
    prerequisite:
      "なし（Platform App Builder / Platform Developer / Platform Developer IIを推奨）",
    officialUrl:
      "https://help.salesforce.com/s/articleView?id=005298972&language=en_US&type=1",
    trailheadUrl: "https://trailhead.salesforce.com/credentials/dataarchitect",
    categories: [
      ["data-modeling-database-design", "Data Modeling/Database Design", 25],
      ["master-data-management", "Master Data Management", 5],
      ["salesforce-data-management", "Salesforce Data Management", 25],
      ["data-governance", "Data Governance", 10],
      [
        "large-data-volume-considerations",
        "Large Data Volume Considerations",
        20,
      ],
      ["data-migration", "Data Migration", 15],
    ],
  },
] as const;

async function main() {
  for (const config of configs) {
    const certification = await db.certification.findUniqueOrThrow({
      where: { slug: config.slug },
      select: {
        id: true,
        _count: { select: { questions: true, categories: true } },
      },
    });
    if (certification._count.questions || certification._count.categories)
      throw new Error(`COMING_SOON_RECORD_NOT_EMPTY:${config.slug}`);
    await db.$transaction(async (tx) => {
      await tx.certification.update({
        where: { id: certification.id },
        data: {
          name: config.name,
          japaneseName: config.japaneseName,
          description: config.description,
          portalCategory: config.category,
          examDurationMinutes: 105,
          examQuestionCount: 60,
          passingScorePercent: config.passing,
          officialUrl: config.officialUrl,
          trailheadUrl: config.trailheadUrl,
          outlineVerifiedAt: verifiedAt,
          releaseName: `${config.release} Exam Guide / Summer '26 GA確認`,
          difficultyLevel: config.difficulty,
          recommendedStudyHoursMin: config.hours[0],
          recommendedStudyHoursMax: config.hours[1],
          prerequisiteText: config.prerequisite,
          updateMemo:
            "Salesforce公式Exam Guideを2026-07-27に確認。既存slugは互換性のため維持。",
          isVisible: true,
          availabilityStatus: "PREPARING",
          retirementStatus: null,
          isPublished: false,
          mockExamEnabled: false,
        },
      });
      for (const [slug, name, weight] of config.categories) {
        await tx.category.create({
          data: {
            certificationId: certification.id,
            slug,
            name,
            description: `${name}の公式試験範囲に沿った学習カテゴリ`,
            sortOrder:
              config.categories.findIndex(([value]) => value === slug) + 1,
            examWeightPercent: weight,
            outlineVerifiedAt: verifiedAt,
            isPublished: true,
          },
        });
      }
    });
  }
  console.log(JSON.stringify({ certificationsPrepared: configs.length }));
}

main()
  .catch((error) => {
    console.error(
      error instanceof Error ? error.message : "PHASE37_SETUP_FAILED",
    );
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
