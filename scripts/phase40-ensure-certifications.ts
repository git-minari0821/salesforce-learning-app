import "dotenv/config";
import { db } from "../src/lib/db";

const verifiedAt = new Date("2026-07-28T00:00:00.000Z");
const configs = [
  {
    slug: "salesforce-certified-marketing-cloud-administrator",
    name: "Salesforce Certified Marketing Cloud Engagement Administrator",
    japaneseName: "Salesforce 認定 Marketing Cloud Engagement Administrator",
    duration: 105,
    passing: 67,
    difficulty: 3,
    hours: [45, 70],
    prerequisite: "なし",
    release: "Winter '25（Winter '26 maintenance確認済み）",
    officialUrl:
      "https://help.salesforce.com/s/articleView?id=005298952&language=en_US&type=1",
    trailheadUrl:
      "https://trailhead.salesforce.com/credentials/marketingcloudadministrator",
    categories: [
      ["digital-marketing-proficiency", "Digital Marketing Proficiency", 13],
      ["subscriber-data-management", "Subscriber Data Management", 18],
      ["setup", "Setup", 38],
      ["channel-management", "Channel Management", 16],
      ["maintenance", "Maintenance", 15],
    ],
  },
  {
    slug: "salesforce-certified-marketing-cloud-email-specialist",
    name: "Salesforce Certified Marketing Cloud Engagement Specialist",
    japaneseName: "Salesforce 認定 Marketing Cloud Engagement Specialist",
    duration: 90,
    passing: 67,
    difficulty: 3,
    hours: [45, 70],
    prerequisite: "なし（MKT101推奨）",
    release: "Summer '23（Winter '26 credential naming確認済み）",
    officialUrl:
      "https://help.salesforce.com/s/articleView?id=005298950&language=en_US&type=1",
    trailheadUrl:
      "https://trailhead.salesforce.com/credentials/marketingcloudengagementspecialist",
    categories: [
      ["email-marketing-best-practices", "Email Marketing Best Practices", 10],
      ["content-creation-delivery", "Content Creation and Delivery", 24],
      ["marketing-automation", "Marketing Automation", 26],
      ["subscriber-data-management", "Subscriber and Data Management", 26],
      ["insights-analytics", "Insights and Analytics", 14],
    ],
  },
  {
    slug: "salesforce-certified-marketing-cloud-developer",
    name: "Salesforce Certified Marketing Cloud Engagement Developer",
    japaneseName: "Salesforce 認定 Marketing Cloud Engagement Developer",
    duration: 105,
    passing: 63,
    difficulty: 4,
    hours: [80, 120],
    prerequisite: "Salesforce Certified Marketing Cloud Engagement Specialist",
    release: "Summer '22（Winter '26 credential naming確認済み）",
    officialUrl:
      "https://help.salesforce.com/s/articleView?id=005298954&language=en_US&type=1",
    trailheadUrl:
      "https://trailhead.salesforce.com/credentials/marketingcloudengagementdeveloper",
    categories: [
      ["data-modeling", "Data Modeling", 14],
      ["programmatic-languages", "Programmatic Languages", 35],
      ["api", "API", 22],
      ["data-management", "Data Management", 22],
      ["security", "Security", 7],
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
    if (certification._count.questions > 0) continue;
    await db.$transaction(async (tx) => {
      await tx.certification.update({
        where: { id: certification.id },
        data: {
          name: config.name,
          japaneseName: config.japaneseName,
          portalCategory: "Marketing",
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
          updateMemo: "Salesforce公式Exam Guideを2026-07-28に確認。",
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
    console.error(error instanceof Error ? error.message : "PHASE40_SETUP_FAILED");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
