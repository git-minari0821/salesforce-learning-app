import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ db: {} }));
import {
  buildPhase20Plan,
  codeReview,
  normalizeQuestion,
  similarity,
} from "@/services/phase20-service";

const valid = {
  categorySlug: "configuration-setup",
  questionText:
    "Salesforce組織で営業時間を設定する必要がある場合、管理者が確認すべき設定はどれですか？",
  questionType: "SINGLE" as const,
  correctChoiceCount: 1,
  difficulty: "MEDIUM" as const,
  explanation:
    "営業時間は組織のサポート時間やエスカレーション処理に関係するため、設定画面から適切に構成します。",
  choices: [
    {
      choiceText: "営業時間設定",
      isCorrect: true,
      explanation: "営業時間を定義する正しい設定です。",
      sortOrder: 1,
    },
    {
      choiceText: "会計年度設定",
      isCorrect: false,
      explanation: "会計年度は営業時間を制御しません。",
      sortOrder: 2,
    },
    {
      choiceText: "通貨管理設定",
      isCorrect: false,
      explanation: "通貨管理は営業時間と無関係です。",
      sortOrder: 3,
    },
    {
      choiceText: "データ分類設定",
      isCorrect: false,
      explanation: "データ分類は営業時間を定義しません。",
      sortOrder: 4,
    },
  ],
  tags: ["設定"],
};

describe("Phase20 plan", () => {
  it("creates ten batches with the approved category and difficulty totals", () => {
    const items = buildPhase20Plan().flat();
    expect(items).toHaveLength(100);
    expect(
      items.filter((item) => item.categorySlug === "agentforce"),
    ).toHaveLength(8);
    expect(
      items.filter((item) => item.categorySlug === "data-analytics-management"),
    ).toHaveLength(17);
    expect(items.filter((item) => item.difficulty === "EASY")).toHaveLength(20);
    expect(items.filter((item) => item.difficulty === "MEDIUM")).toHaveLength(
      60,
    );
    expect(items.filter((item) => item.difficulty === "HARD")).toHaveLength(20);
  });
});

describe("Phase20 quality checks", () => {
  it("accepts a structurally valid question", () => {
    expect(codeReview(valid)).toEqual([]);
  });
  it("rejects invalid correct counts and missing explanations", () => {
    const invalid = {
      ...valid,
      correctChoiceCount: 2,
      choices: valid.choices.map((choice) => ({
        ...choice,
        explanation: "短い",
      })),
    };
    expect(codeReview(invalid)).toContain("CORRECT_COUNT_MISMATCH");
    expect(codeReview(invalid)).toContain("CHOICE_EXPLANATION_INSUFFICIENT");
  });
  it("rejects duplicate, semantically overlapping, and biased choices", () => {
    const duplicate = {
      ...valid,
      choices: valid.choices.map((choice, index) => ({
        ...choice,
        choiceText: index < 2 ? "同じ選択肢" : choice.choiceText,
      })),
    };
    expect(codeReview(duplicate)).toContain("CHOICE_DUPLICATE");

    const biased = {
      ...valid,
      choices: valid.choices.map((choice, index) => ({
        ...choice,
        choiceText:
          index === 0
            ? "正解だけが不自然に長く具体的な説明を含む選択肢になっています"
            : `短${index}`,
      })),
    };
    expect(codeReview(biased)).toContain("CHOICE_LENGTH_BIAS");
  });
  it("normalizes exact variants and detects similar wording", () => {
    expect(normalizeQuestion("Ａ B、C！")).toBe("abc");
    expect(similarity(valid.questionText, `${valid.questionText} `)).toBe(1);
  });
});
