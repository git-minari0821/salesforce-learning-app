import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is required for seed");

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

const categories = [
  ["configuration-setup", "設定とセットアップ"],
  ["object-manager", "オブジェクトマネージャー"],
  ["sales-marketing", "セールスとマーケティング"],
  ["service-support", "サービスとサポート"],
  ["productivity-collaboration", "生産性向上とコラボレーション"],
] as const;

const additionalCertifications = [
  {
    slug: "salesforce-certified-platform-app-builder",
    name: "Salesforce 認定 Platform App Builder",
    description:
      "Salesforce Platformの宣言的なカスタマイズによるアプリケーション設計・構築を学ぶコース",
    sortOrder: 20,
    officialUrl:
      "https://trailhead.salesforce.com/credentials/platformappbuilder",
    categories: [
      ["salesforce-fundamentals", "Salesforce Fundamentals", 23],
      ["user-interface", "User Interface", 17],
      ["data-modeling-management", "Data Modeling and Management", 22],
      [
        "business-logic-process-automation",
        "Business Logic and Process Automation",
        28,
      ],
      ["app-deployment", "App Deployment", 10],
    ],
  },
  {
    slug: "salesforce-certified-platform-developer-i",
    name: "Salesforce 認定 Platform Developer I",
    description:
      "Salesforce Platformのプログラマティックなビジネスロジックとユーザーインターフェース開発を学ぶコース",
    sortOrder: 30,
    officialUrl:
      "https://trailhead.salesforce.com/content/learn/trails/platform-developer-i-certification-study-guide",
    categories: [
      ["developer-fundamentals", "Developer Fundamentals", 27],
      ["process-automation-logic", "Process Automation and Logic", 28],
      ["user-interface", "User Interface", 25],
      [
        "testing-debugging-deployment",
        "Testing, Debugging, and Deployment",
        20,
      ],
    ],
  },
] as const;

const questions = [
  [
    0,
    "組織の営業時間を設定する場所はどこですか？",
    "設定の［会社の設定］から営業時間を設定します。",
  ],
  [
    0,
    "ユーザーを一時的にログイン不能にする設定はどれですか？",
    "ユーザーレコードの［凍結］でログインを停止できます。",
  ],
  [
    1,
    "項目レベルセキュリティが制御するものは何ですか？",
    "プロファイル等ごとに項目の参照・編集可否を制御します。",
  ],
  [
    1,
    "複数のオブジェクト間で共通利用できる選択肢はどれですか？",
    "グローバル値セットを利用します。",
  ],
  [
    2,
    "リードを取引開始済みにすると作成できるレコードはどれですか？",
    "取引先、取引先責任者、必要に応じて商談が作成されます。",
  ],
  [
    2,
    "商談の売上予測分類に影響する標準項目はどれですか？",
    "商談フェーズが売上予測分類に対応します。",
  ],
  [
    3,
    "ケースを適切なキューへ自動振り分けする機能はどれですか？",
    "ケース割り当てルールを使用します。",
  ],
  [
    3,
    "顧客が自己解決できる記事を管理する機能はどれですか？",
    "Salesforce Knowledgeを使用します。",
  ],
  [
    4,
    "レコード更新をチームへ自動通知する宣言的機能はどれですか？",
    "レコードトリガーフローから通知できます。",
  ],
  [
    4,
    "レポートを定期的にメール配信する機能はどれですか？",
    "レポートの登録（サブスクライブ）を使用します。",
  ],
] as const;

async function main() {
  const certification = await prisma.certification.upsert({
    where: { slug: "salesforce-certified-administrator" },
    update: { isPublished: true },
    create: {
      slug: "salesforce-certified-administrator",
      name: "Salesforce 認定アドミニストレーター",
      description: "Salesforce管理者向け認定資格の学習コース",
      isPublished: true,
      examQuestionCount: 60,
      examDurationMinutes: 105,
      passingScorePercent: 65,
      mockExamEnabled: true,
    },
  });

  const seededCategories = await Promise.all(
    categories.map(([slug, name], sortOrder) =>
      prisma.category.upsert({
        where: {
          certificationId_slug: { certificationId: certification.id, slug },
        },
        update: { name, sortOrder },
        create: { certificationId: certification.id, slug, name, sortOrder },
      }),
    ),
  );

  const existingSeedQuestions = await prisma.question.count({
    where: { certificationId: certification.id, sourceNote: "phase-1-seed" },
  });
  if (existingSeedQuestions === 0)
    await Promise.all(
      questions.map(([categoryIndex, questionText, explanation], index) =>
        prisma.question.create({
          data: {
            certificationId: certification.id,
            categoryId: seededCategories[categoryIndex].id,
            questionText,
            explanation,
            questionType: "SINGLE",
            correctChoiceCount: 1,
            difficulty: index % 3 === 0 ? "EASY" : "MEDIUM",
            status: "PUBLISHED",
            verifiedAt: new Date(),
            sourceNote: "phase-1-seed",
            choices: {
              create: [
                {
                  choiceText: explanation.replace(/。$/, ""),
                  isCorrect: true,
                  sortOrder: 1,
                },
                { choiceText: "プロファイルを削除する", sortOrder: 2 },
                { choiceText: "共有ルールだけを変更する", sortOrder: 3 },
                { choiceText: "データローダーを実行する", sortOrder: 4 },
              ],
            },
          },
        }),
      ),
    );

  for (const definition of additionalCertifications) {
    const added = await prisma.certification.upsert({
      where: { slug: definition.slug },
      update: {},
      create: {
        slug: definition.slug,
        name: definition.name,
        description: definition.description,
        isPublished: true,
        sortOrder: definition.sortOrder,
        officialUrl: definition.officialUrl,
        outlineVerifiedAt: new Date("2026-07-19T00:00:00.000Z"),
        mockExamEnabled: false,
      },
    });
    for (const [slug, name, examWeightPercent] of definition.categories) {
      await prisma.category.upsert({
        where: {
          certificationId_slug: { certificationId: added.id, slug },
        },
        update: {},
        create: {
          certificationId: added.id,
          slug,
          name,
          sortOrder: definition.categories.findIndex(
            ([categorySlug]) => categorySlug === slug,
          ),
          examWeightPercent,
          outlineVerifiedAt: new Date("2026-07-19T00:00:00.000Z"),
          isPublished: true,
        },
      });
    }
  }

  const adminEmails = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
  if (adminEmails.length)
    await prisma.user.updateMany({
      where: { email: { in: adminEmails } },
      data: { role: "ADMIN" },
    });
  console.log(
    `Seeded ${questions.length} questions and ${seededCategories.length} categories.`,
  );
}

main().finally(() => prisma.$disconnect());
