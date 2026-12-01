import { describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.DATABASE_URL = "postgresql://user:password@localhost:5432/test";
  process.env.DIRECT_URL = "postgresql://user:password@localhost:5432/test";
  process.env.AUTH_SECRET = "test-secret-that-is-at-least-32-characters";
});
vi.mock("@/lib/db", () => ({ db: {} }));

import {
  authoredFileSchema,
  authoredPromptVersion,
  checkAuthoredQuestions,
  isOfficialSourceUrl,
} from "./authored-import-service";
import { isUnbilledFailure } from "./phase20-service";

const question = (text: string, overrides: Record<string, unknown> = {}) => ({
  categorySlug: "cloud-concepts",
  difficulty: "MEDIUM" as const,
  questionType: "SINGLE" as const,
  correctChoiceCount: 1,
  questionText: text,
  explanation:
    "クラウドでは需要の変化に応じてリソースを素早く拡張・縮小でき、使った分だけ支払う従量課金を利用できます。初期投資を抑えられる点も利点です。",
  tags: ["クラウド"],
  choices: [
    "需要に応じて素早く拡張できる",
    "必ず初期費用が増える",
    "物理サーバーの購入が必須",
    "利用量に関係なく料金が固定",
  ].map((choiceText, index) => ({
    choiceText,
    isCorrect: index === 0,
    explanation: `選択肢${index + 1}がなぜ正しいか誤りかを説明します。`,
    sortOrder: index + 1,
  })),
  ...overrides,
});

const context = {
  certificationId: "cert",
  categories: new Map([["cloud-concepts", "cat-1"]]),
  existingTexts: ["既存の問題文で、オンプレミスとの違いを問うものです。"],
};

describe("authored question checks", () => {
  it("passes a well-formed question", () => {
    const [result] = checkAuthoredQuestions(
      [
        question(
          "クラウドコンピューティングの主な利点として最も適切なものはどれですか。",
        ),
      ],
      context,
    );
    expect(result.reasons).toEqual([]);
    expect(result.categoryId).toBe("cat-1");
  });

  it("flags unknown categories, duplicates and non-official sources", () => {
    const text =
      "クラウドコンピューティングの主な利点として最も適切なものはどれですか。";
    const results = checkAuthoredQuestions(
      [
        question(text),
        question(text, { sourceUrl: "https://example.com/blog" }),
        question("別の分野の問題文です。適切なものを選んでください。", {
          categorySlug: "unknown",
        }),
      ],
      context,
    );
    expect(results[1].reasons).toEqual(
      expect.arrayContaining([
        "DUPLICATE_OR_SIMILAR",
        "SOURCE_URL_NOT_OFFICIAL",
      ]),
    );
    expect(results[2].reasons).toContain("UNKNOWN_CATEGORY");
  });

  it("flags answer-length clues via the shared code review", () => {
    const biased = question(
      "長さの偏りを確認するための問題文です。どれですか。",
    );
    biased.choices[0].choiceText =
      "需要の変化に合わせてリソースを自動的かつ迅速に拡張・縮小でき、使った分だけ支払える";
    const [result] = checkAuthoredQuestions([biased], context);
    expect(result.reasons).toContain("CHOICE_LENGTH_BIAS");
  });
});

describe("authored file format", () => {
  it("requires exactly four choices and a safe batch label", () => {
    const base = {
      certificationSlug: "microsoft-azure-fundamentals",
      batchLabel: "batch-01",
      authorModel: "claude-opus-5-5",
      questions: [question("問題文です。どれですか。")],
    };
    expect(authoredFileSchema.safeParse(base).success).toBe(true);
    expect(
      authoredFileSchema.safeParse({ ...base, batchLabel: "Batch 01" }).success,
    ).toBe(false);
    expect(
      authoredFileSchema.safeParse({
        ...base,
        questions: [
          { ...question("x"), choices: question("x").choices.slice(0, 3) },
        ],
      }).success,
    ).toBe(false);
  });

  it("builds a prompt version per batch", () => {
    expect(
      authoredPromptVersion("aws-certified-cloud-practitioner", "batch-01"),
    ).toBe("authored-v1:aws-certified-cloud-practitioner:batch-01");
  });
});

describe("source URLs and failure billing", () => {
  it.each([
    ["https://learn.microsoft.com/ja-jp/azure/", true],
    ["https://docs.aws.amazon.com/whitepapers/", true],
    ["https://help.salesforce.com/s/articleView", true],
    [
      "https://success.outsystems.com/documentation/outsystems_developer_cloud/",
      true,
    ],
    ["https://www.ipa.go.jp/shiken/syllabus/index.html", true],
    ["https://www.jdla.org/certificate/general/", true],
    ["https://elaws.e-gov.go.jp/document?lawid=415AC0000000057", true],
    ["https://www.ipa.go.jp.evil.example/", false],
    ["https://docs.databricks.com/aws/en/data-governance/unity-catalog/", true],
    [
      "https://www.cisco.com/site/us/en/learn/training-certifications/exams/ccna.html",
      true,
    ],
    ["https://linuc.org/linuc1/range/", true],
    ["https://man7.org/linux/man-pages/man1/ls.1.html", true],
    ["https://www.outsystems.com/forums/discussion/1/", false],
    ["http://learn.microsoft.com/", false],
    ["https://learn.microsoft.com.evil.example/", false],
    ["not a url", false],
  ])("isOfficialSourceUrl(%s) = %s", (url, expected) => {
    expect(isOfficialSourceUrl(url)).toBe(expected);
  });

  it("treats 4xx except 429 as unbilled", () => {
    expect(isUnbilledFailure("AI_REQUEST_FAILED_400")).toBe(true);
    expect(isUnbilledFailure("AI_REQUEST_FAILED_429")).toBe(false);
    expect(isUnbilledFailure("AI_REQUEST_FAILED_529")).toBe(false);
    expect(isUnbilledFailure("AI_TIMEOUT")).toBe(false);
  });
});
