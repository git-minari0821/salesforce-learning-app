import "dotenv/config";
import { db } from "../src/lib/db";

const verifiedAt = new Date("2026-07-28T00:00:00.000Z");
const configs = [
  {
    slug: "salesforce-certified-data-architect",
    name: "Salesforce Certified Platform Data Architect",
    duration: 105,
    passing: 58,
    release: "Spring '23",
    officialUrl:
      "https://help.salesforce.com/s/articleView?id=005298972&language=en_US&type=1",
    trailheadUrl: "https://trailhead.salesforce.com/credentials/dataarchitect",
    categories: [
      ["data-modeling-database-design", "Data Modeling/Database Design", 25],
      ["master-data-management", "Master Data Management", 5],
      ["salesforce-data-management", "Salesforce Data Management", 25],
      ["data-governance", "Data Governance", 10],
      ["large-data-volume-considerations", "Large Data Volume Considerations", 20],
      ["data-migration", "Data Migration", 15],
    ],
  },
  {
    slug: "salesforce-certified-sharing-visibility-architect",
    name: "Salesforce Certified Platform Sharing and Visibility Architect",
    duration: 120,
    passing: 58,
    release: "Winter '23",
    officialUrl:
      "https://help.salesforce.com/s/articleView?id=005298977&language=en_US&type=1",
    trailheadUrl:
      "https://trailhead.salesforce.com/credentials/platformsharingandvisibilityarchitect",
    categories: [
      ["object-field-permissions", "Permissions to Standard Objects, Custom Objects, and Fields", 27],
      ["record-level-access", "Access to Records", 39],
      ["access-to-other-data", "Access to Other Data", 16],
      ["security-model-implications", "Implications of Security Model Choice", 18],
    ],
  },
  {
    slug: "salesforce-certified-integration-architect",
    name: "Salesforce Certified Platform Integration Architect",
    duration: 105,
    passing: 67,
    release: "Summer '23",
    officialUrl:
      "https://help.salesforce.com/s/articleView?id=005298980&language=en_US&type=1",
    trailheadUrl:
      "https://trailhead.salesforce.com/credentials/platformintegrationarchitect",
    categories: [
      ["current-system-landscape", "Evaluate the Current System Landscape", 8],
      ["business-needs", "Evaluate Business Needs", 11],
      ["integration-requirements", "Translate Needs to Integration Requirements", 22],
      ["integration-solution-design", "Design Integration Solutions", 28],
      ["integration-solution-build", "Build Integration Solutions", 23],
      ["integration-maintenance", "Maintain Integration Solutions", 8],
    ],
  },
  {
    slug: "salesforce-certified-identity-access-management-architect",
    name: "Salesforce Certified Platform Identity and Access Management Architect",
    duration: 120,
    passing: 65,
    release: "Summer '23",
    officialUrl:
      "https://help.salesforce.com/s/articleView?id=005298975&language=en_US&type=1",
    trailheadUrl:
      "https://trailhead.salesforce.com/credentials/identityandaccessmanagementarchitect",
    categories: [
      ["identity-management-concepts", "Identity Management Concepts", 17],
      ["accepting-third-party-identity", "Accepting Third-Party Identity in Salesforce", 21],
      ["salesforce-as-identity-provider", "Salesforce as an Identity Provider", 17],
      ["access-management-best-practices", "Access Management Best Practices", 15],
      ["salesforce-identity", "Salesforce Identity", 12],
      ["external-identity", "Community (Partner and Customer)", 18],
    ],
  },
] as const;

async function main() {
  for (const config of configs) {
    const certification = await db.certification.findUniqueOrThrow({
      where: { slug: config.slug },
      include: { categories: { select: { slug: true } }, _count: { select: { questions: true } } },
    });
    if (certification._count.questions > 0) continue;
    await db.$transaction(async (tx) => {
      await tx.certification.update({
        where: { id: certification.id },
        data: {
          name: config.name,
          portalCategory: "Architect",
          examDurationMinutes: config.duration,
          examQuestionCount: 60,
          passingScorePercent: config.passing,
          officialUrl: config.officialUrl,
          trailheadUrl: config.trailheadUrl,
          outlineVerifiedAt: verifiedAt,
          releaseName: `${config.release} official Exam Guide; Summer '26 GA checked`,
          difficultyLevel: 5,
          recommendedStudyHoursMin: 100,
          recommendedStudyHoursMax: 160,
          prerequisiteText: "None required; advanced Salesforce platform experience recommended",
          updateMemo: "Official Salesforce Exam Guide verified 2026-07-28.",
          isVisible: true,
          availabilityStatus: "PREPARING",
          isPublished: false,
          mockExamEnabled: false,
        },
      });
      for (const [slug, name, weight] of config.categories) {
        if (certification.categories.some((category) => category.slug === slug)) continue;
        await tx.category.create({
          data: {
            certificationId: certification.id,
            slug,
            name,
            description: `${name} official exam domain`,
            sortOrder: config.categories.findIndex(([value]) => value === slug) + 1,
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
    console.error(error instanceof Error ? error.message : "PHASE39_SETUP_FAILED");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
