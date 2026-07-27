import "dotenv/config";
import { db } from "../src/lib/db";

const verifiedAt = new Date("2026-07-27T00:00:00.000Z");
const configs = [
  {
    slug: "salesforce-certified-platform-developer-ii",
    name: "Salesforce Certified Platform Developer II",
    japaneseName: "Salesforce 認定 Platform Developer II",
    description:
      "Lightning Platformで保守性と拡張性に優れた高度なプログラマティックソリューションを設計・実装する力を学びます。",
    examDurationMinutes: 120,
    examQuestionCount: 60,
    passingScorePercent: 70,
    releaseName: "Winter '24 Exam Guide / Summer '26 GA確認",
    difficultyLevel: 5,
    recommendedStudyHoursMin: 150,
    recommendedStudyHoursMax: 200,
    prerequisiteText: "Salesforce Certified Platform Developer",
    officialUrl:
      "https://help.salesforce.com/s/articleView?id=005298967&language=en_US&type=1",
    trailheadUrl:
      "https://trailhead.salesforce.com/users/strailhead/trailmixes/prepare-for-your-salesforce-platform-developer-ii-credential",
    categories: [
      ["advanced-developer-fundamentals", "Advanced Developer Fundamentals", 15],
      ["process-automation-logic-integration", "Process Automation, Logic, and Integration", 27],
      ["user-interface", "User Interface", 20],
      ["testing-debugging-deployment", "Testing, Debugging, and Deployment", 20],
      ["performance", "Performance", 18],
    ],
  },
  {
    slug: "salesforce-certified-javascript-developer-i",
    name: "Salesforce Certified JavaScript Developer",
    japaneseName: "Salesforce 認定 JavaScript Developer（旧 JavaScript Developer I）",
    description:
      "JavaScriptの言語機能、ブラウザ、非同期処理、テスト、デバッグを実務シナリオで体系的に学びます。",
    examDurationMinutes: 105,
    examQuestionCount: 60,
    passingScorePercent: 65,
    releaseName: "Summer '22 Exam Guide / Summer '26 GA確認",
    difficultyLevel: 3,
    recommendedStudyHoursMin: 60,
    recommendedStudyHoursMax: 90,
    prerequisiteText: "なし",
    officialUrl:
      "https://help.salesforce.com/s/articleView?id=005298945&language=en_US&type=1",
    trailheadUrl:
      "https://trailhead.salesforce.com/credentials/javascriptdeveloper",
    categories: [
      ["variables-types-collections", "Variables, Types, and Collections", 23],
      ["objects-functions-classes", "Objects, Functions, and Classes", 25],
      ["browsers-events", "Browsers and Events", 17],
      ["debugging-error-handling", "Debugging and Error Handling", 7],
      ["asynchronous-programming", "Asynchronous Programming", 13],
      ["server-side-javascript", "Server-Side JavaScript", 8],
      ["testing", "Testing", 7],
    ],
  },
] as const;

const learningMetadata: Record<string, [number, number, number, string]> = {
  "salesforce-certified-platform-foundations": [2, 20, 30, "なし"],
  "salesforce-certified-administrator": [3, 50, 70, "なし"],
  "salesforce-certified-platform-administrator-ii": [4, 80, 120, "Salesforce Certified Platform Administrator"],
  "salesforce-certified-platform-app-builder": [3, 50, 80, "なし"],
  "salesforce-certified-platform-developer-i": [4, 80, 120, "なし"],
};

async function main() {
  for (const [slug, [difficultyLevel, min, max, prerequisiteText]] of Object.entries(learningMetadata))
    await db.certification.updateMany({
      where: { slug },
      data: { difficultyLevel, recommendedStudyHoursMin: min, recommendedStudyHoursMax: max, prerequisiteText },
    });

  for (const config of configs) {
    const certification = await db.certification.findUniqueOrThrow({
      where: { slug: config.slug },
      select: { id: true, _count: { select: { questions: true, categories: true } } },
    });
    if (certification._count.questions > 0)
      throw new Error(`CERTIFICATION_NOT_EMPTY:${config.slug}`);
    await db.$transaction(async (tx) => {
      await tx.certification.update({
        where: { id: certification.id },
        data: {
          name: config.name,
          japaneseName: config.japaneseName,
          description: config.description,
          portalCategory: "Developer",
          examDurationMinutes: config.examDurationMinutes,
          examQuestionCount: config.examQuestionCount,
          passingScorePercent: config.passingScorePercent,
          releaseName: config.releaseName,
          difficultyLevel: config.difficultyLevel,
          recommendedStudyHoursMin: config.recommendedStudyHoursMin,
          recommendedStudyHoursMax: config.recommendedStudyHoursMax,
          prerequisiteText: config.prerequisiteText,
          officialUrl: config.officialUrl,
          trailheadUrl: config.trailheadUrl,
          outlineVerifiedAt: verifiedAt,
          updateMemo: "公式Exam Guideを2026-07-27に確認。推奨学習時間は当サービス独自目安。",
          isPublished: false,
          mockExamEnabled: false,
        },
      });
      if (certification._count.categories === 0)
        for (const [slug, name, examWeightPercent] of config.categories)
          await tx.category.create({
            data: {
              certificationId: certification.id,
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
  console.log(JSON.stringify({ certificationsPrepared: configs.length }));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "PHASE35_SETUP_FAILED");
  process.exitCode = 1;
}).finally(() => db.$disconnect());
