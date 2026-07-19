import { describe, expect, it, vi } from "vitest";
import { encodeCsv, parseCsv, type CsvRecord } from "@/lib/csv";

vi.mock("@/lib/db", () => ({
  db: {
    certification: {
      findMany: vi.fn(async () => [{ id: "cert-id", slug: "cert" }]),
    },
    category: {
      findMany: vi.fn(async () => [
        { id: "cat-id", slug: "cat", certificationId: "cert-id" },
      ]),
    },
  },
}));
import { validateCsvRows } from "@/services/csv-question-service";

const actor = { id: "admin", role: "ADMIN" as const };
const base: CsvRecord = {
  certification_slug: "cert",
  category_slug: "cat",
  question_text: "Question",
  question_type: "SINGLE",
  correct_choice_count: "1",
  difficulty: "MEDIUM",
  explanation: "Explanation",
  status: "DRAFT",
  source_url: "",
  source_note: "",
  verified_at: "",
  tags: "one|two",
  choice_1_text: "A",
  choice_1_correct: "yes",
  choice_1_explanation: "A reason",
  choice_2_text: "B",
  choice_2_correct: "no",
  choice_2_explanation: "B reason",
};
const validate = (records: CsvRecord[]) =>
  validateCsvRows(actor, parseCsv(encodeCsv(records)));

describe("CSV row business validation", () => {
  it("accepts a valid CSV row and boolean variants", async () => {
    const result = await validate([base]);
    expect(result.valid).toHaveLength(1);
    expect(result.errors).toHaveLength(0);
  });
  it("rejects unknown certification and category", async () => {
    const result = await validate([
      { ...base, certification_slug: "missing" },
      { ...base, category_slug: "missing" },
    ]);
    expect(result.valid).toHaveLength(0);
    expect(result.errors.map((item) => item.field)).toEqual(
      expect.arrayContaining(["certification_slug", "category_slug"]),
    );
  });
  it("rejects incorrect SINGLE and MULTIPLE answer counts per row", async () => {
    const single = {
      ...base,
      correct_choice_count: "2",
      choice_2_correct: "true",
    };
    const multiple = {
      ...base,
      question_type: "MULTIPLE",
      correct_choice_count: "1",
    };
    const result = await validate([single, multiple]);
    expect(result.valid).toHaveLength(0);
    expect(new Set(result.errors.map((item) => item.line))).toEqual(
      new Set([2, 3]),
    );
  });
  it("keeps valid rows when another row is invalid", async () => {
    const result = await validate([base, { ...base, question_text: "" }]);
    expect(result.valid).toHaveLength(1);
    expect(result.errors.some((item) => item.line === 3)).toBe(true);
  });
});
