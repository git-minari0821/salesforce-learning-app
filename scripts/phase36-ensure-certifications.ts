import "dotenv/config";
import { db } from "../src/lib/db";

const verifiedAt = new Date("2026-07-27T00:00:00.000Z");
const configs = [
  {
    slug: "salesforce-certified-sales-cloud-consultant",
    japaneseName: "Salesforce 認定 Sales Cloud コンサルタント",
    description:
      "顧客要件を持続可能で拡張性の高いSales Cloudソリューションへ変換する力を学びます。",
    passing: 69,
    release: "Summer '25",
    difficulty: 4,
    hours: [80, 120],
    prerequisite: "Salesforce Certified Platform Administrator",
    officialUrl:
      "https://help.salesforce.com/s/articleView?id=005298976&language=en_US&type=1",
    categories: [
      ["sales-lifecycle", "Sales Lifecycle", 20],
      [
        "consulting-implementation-strategies",
        "Consulting and Implementation Strategies",
        25,
      ],
      [
        "practical-sales-cloud-expertise",
        "Practical Application of Sales Cloud Expertise",
        24,
      ],
      ["data-management", "Data Management", 18],
      ["predictive-generative-ai", "Predictive and Generative AI", 13],
    ],
  },
  {
    slug: "salesforce-certified-service-cloud-consultant",
    japaneseName: "Salesforce 認定 Service Cloud コンサルタント",
    description:
      "コンタクトセンターとデジタルサービスの要件を拡張可能なService Cloud設計へ落とし込む力を学びます。",
    passing: 67,
    release: "Summer '25",
    difficulty: 4,
    hours: [80, 120],
    prerequisite: "Salesforce Certified Platform Administrator",
    officialUrl:
      "https://help.salesforce.com/s/articleView?id=005298989&language=en_US&type=1",
    categories: [
      ["industry-knowledge", "Industry Knowledge", 12],
      ["implementation-strategies", "Implementation Strategies", 12],
      ["service-cloud-solution-design", "Service Cloud Solution Design", 15],
      ["knowledge-management", "Knowledge Management", 12],
      ["intake-interaction-channels", "Intake and Interaction Channels", 13],
      ["case-management", "Case Management", 13],
      ["contact-center-analytics", "Contact Center Analytics", 13],
      ["integrations", "Integrations", 10],
    ],
  },
  {
    slug: "salesforce-certified-experience-cloud-consultant",
    japaneseName: "Salesforce 認定 Experience Cloud コンサルタント",
    description:
      "安全で使いやすく拡張可能な顧客・パートナーExperienceを設計、構築、運用する力を学びます。",
    passing: 65,
    release: "Winter '23",
    difficulty: 4,
    hours: [70, 110],
    prerequisite: "Salesforce Certified Platform Administrator",
    officialUrl:
      "https://help.salesforce.com/s/articleView?id=005298944&language=en_US&type=1",
    categories: [
      ["experience-cloud-basics", "Experience Cloud Basics", 8],
      [
        "sharing-visibility-licensing",
        "Sharing, Visibility, and Licensing",
        17,
      ],
      [
        "branding-personalization-content",
        "Branding, Personalization, and Content",
        15,
      ],
      ["templates-themes", "Templates and Themes", 10],
      ["user-creation-authentication", "User Creation and Authentication", 13],
      ["adoption-analytics", "Adoption and Analytics", 5],
      [
        "administration-setup-configuration",
        "Administration, Setup, and Configuration",
        25,
      ],
      [
        "customization-considerations-limitations",
        "Customization Considerations and Limitations",
        7,
      ],
    ],
  },
  {
    slug: "salesforce-certified-field-service-consultant",
    japaneseName: "Salesforce 認定 Field Service コンサルタント",
    description:
      "フィールドサービス業務をリソース、作業、スケジュール、モバイル、在庫を横断して設計する力を学びます。",
    passing: 63,
    release: "Spring '23",
    difficulty: 4,
    hours: [90, 130],
    prerequisite:
      "Salesforce Certified Platform Administrator / Salesforce Certified Service Cloud Consultant",
    officialUrl:
      "https://help.salesforce.com/s/articleView?id=005298947&language=en_US&type=1",
    categories: [
      ["managing-resources", "Managing Resources", 16],
      ["managing-work-orders", "Managing Work Orders", 23],
      ["scheduling-optimization", "Managing Scheduling and Optimization", 28],
      ["configuring-mobility", "Configuring Mobility", 10],
      ["managing-inventory", "Managing Inventory", 8],
      ["managing-assets", "Managing Assets", 5],
      ["configuring-maintenance-plans", "Configuring Maintenance Plans", 5],
      ["permissions-sharing", "Permissions and Sharing", 5],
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
          japaneseName: config.japaneseName,
          description: config.description,
          portalCategory: "Consultant",
          examDurationMinutes: 105,
          examQuestionCount: 60,
          passingScorePercent: config.passing,
          officialUrl: config.officialUrl,
          outlineVerifiedAt: verifiedAt,
          releaseName: `${config.release} Exam Guide / Summer '26 GA確認`,
          difficultyLevel: config.difficulty,
          recommendedStudyHoursMin: config.hours[0],
          recommendedStudyHoursMax: config.hours[1],
          prerequisiteText: config.prerequisite,
          updateMemo:
            "Salesforce公式Exam Guideを2026-07-27に確認。日本語試験の合格基準を採用。",
          isPublished: false,
          mockExamEnabled: false,
        },
      });
      for (const [slug, name, weight] of config.categories)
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
    });
  }
  console.log(JSON.stringify({ certificationsPrepared: configs.length }));
}
main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : "PHASE36_SETUP_FAILED");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
