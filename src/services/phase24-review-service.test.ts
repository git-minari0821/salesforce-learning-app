import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ db: {} }));
import {
  jaccardSimilarity,
  normalizeReviewText,
  semanticSimilarity,
} from "@/services/phase24-review-service";

describe("Phase24 similarity inspection", () => {
  it("normalizes company names, digits and punctuation", () => {
    expect(normalizeReviewText("株式会社Aの管理者が 100 件を確認。")).toBe(
      "aのが#件を確認",
    );
  });

  it("detects a scenario changed only by company name and number", () => {
    const left = {
      id: "left",
      questionText:
        "株式会社Aは100件の取引先を一括更新したい。管理者はどの機能を使うべきですか。",
      choices: [
        { choiceText: "データローダーを使う", isCorrect: true },
        { choiceText: "レポートを使う", isCorrect: false },
      ],
    };
    const right = {
      id: "right",
      questionText:
        "会社Bは500件の取引先を一括更新したい。管理者はどの機能を使うべきですか。",
      choices: [
        { choiceText: "データローダーを使う", isCorrect: true },
        { choiceText: "ダッシュボードを使う", isCorrect: false },
      ],
    };
    expect(semanticSimilarity(left, right).stem).toBeGreaterThan(0.75);
    expect(semanticSimilarity(left, right).score).toBeGreaterThan(0.6);
  });

  it("keeps unrelated scenarios below the duplicate threshold", () => {
    expect(
      jaccardSimilarity(
        "共有ルールでレコードアクセスを拡張する。",
        "フローで商談承認を自動化する。",
      ),
    ).toBeLessThan(0.3);
  });
});
