import "dotenv/config";
import { db } from "../src/lib/db";

const verifiedAt = new Date("2026-07-28T00:00:00.000Z");
const configs = [
  {
    slug: "salesforce-certified-crm-analytics-consultant",
    name: "Salesforce Certified CRM Analytics and Einstein Discovery Consultant",
    japaneseName:
      "Salesforce 認定 CRM Analytics and Einstein Discovery Consultant",
    portalCategory: "Data",
    duration: 90,
    passing: 65,
    difficulty: 4,
    hours: [80, 120],
    prerequisite: "なし",
    release: "Spring '24（Spring '26 maintenance確認済み）",
    officialUrl:
      "https://help.salesforce.com/s/articleView?id=005298935&language=en_US&type=1",
    trailheadUrl:
      "https://trailhead.salesforce.com/content/learn/trails/study-for-the-einstein-analytics-and-discovery-consultant-exam",
    categories: [
      ["admin-configuration", "Admin/Configuration", 17],
      ["data-layer", "Data Layer", 23],
      ["security", "Security", 16],
      ["analytics-dashboard-design", "Analytics Dashboard Design", 13],
      [
        "analytics-dashboard-implementation",
        "Analytics Dashboard Implementation",
        19,
      ],
      ["einstein-discovery", "Einstein Discovery", 12],
    ],
  },
  {
    slug: "salesforce-certified-strategy-designer",
    name: "Salesforce Certified Platform Strategy Designer",
    japaneseName: "Salesforce 認定 Platform Strategy Designer",
    portalCategory: "Designer",
    duration: 105,
    passing: 70,
    difficulty: 4,
    hours: [60, 100],
    prerequisite: "なし",
    release: "Spring '23（Spring '26 maintenance確認済み）",
    officialUrl:
      "https://help.salesforce.com/s/articleView?id=005298981&language=en_US&type=1",
    trailheadUrl:
      "https://trailhead.salesforce.com/credentials/platformstrategydesigner",
    categories: [
      ["value-design", "Value Design", 32],
      ["tools-artifacts", "Tools and Artifacts", 23],
      ["intangible-deliverables", "Intangible Deliverables", 26],
      [
        "leveraging-adjacent-roles-skills",
        "Leveraging Adjacent Roles/Skills",
        19,
      ],
    ],
  },
] as const;

async function main() {
for (const config of configs) {
  const certification = await db.certification.findUniqueOrThrow({
    where: { slug: config.slug },
    include: {
      categories: { select: { slug: true } },
      _count: { select: { questions: true } },
    },
  });
  if (certification._count.questions > 0)
    throw new Error(`EXISTING_QUESTIONS:${config.slug}`);
  await db.$transaction(async (tx) => {
    await tx.certification.update({
      where: { id: certification.id },
      data: {
        name: config.name,
        japaneseName: config.japaneseName,
        portalCategory: config.portalCategory,
        examDurationMinutes: config.duration,
        examQuestionCount: 60,
        passingScorePercent: config.passing,
        officialUrl: config.officialUrl,
        trailheadUrl: config.trailheadUrl,
        outlineVerifiedAt: verifiedAt,
        releaseName: config.release,
        difficultyLevel: config.difficulty,
        recommendedStudyHoursMin: config.hours[0],
        recommendedStudyHoursMax: config.hours[1],
        prerequisiteText: config.prerequisite,
        updateMemo:
          "Salesforce公式Exam Guide・Trailheadを2026-07-28に確認。旧称・短縮名は検索aliasとして扱う。",
        isVisible: true,
        availabilityStatus: "PREPARING",
        isPublished: false,
        mockExamEnabled: false,
      },
    });
    for (const [slug, name, weight] of config.categories) {
      if (certification.categories.some((category) => category.slug === slug))
        continue;
      await tx.category.create({
        data: {
          certificationId: certification.id,
          slug,
          name,
          description: `${name} official exam domain`,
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
console.log(JSON.stringify({ prepared: configs.length }));
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "PHASE41_SETUP_FAILED");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
