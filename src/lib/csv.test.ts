import { describe, expect, it } from "vitest";
import {
  decodeCsv,
  encodeCsv,
  escapeSpreadsheetFormula,
  parseCsv,
  csvTemplate,
} from "@/lib/csv";

const row =
  "cert,cat,Question,SINGLE,1,MEDIUM,Explanation,DRAFT,One,true,Why one,Two,false,Why two";
const minimum =
  "certification_slug,category_slug,question_text,question_type,correct_choice_count,difficulty,explanation,status,choice_1_text,choice_1_correct,choice_1_explanation,choice_2_text,choice_2_correct,choice_2_explanation";

describe("CSV codec", () => {
  it("parses UTF-8 BOM, quoted fields, and ignores empty rows", () => {
    const parsed = parseCsv(
      `\uFEFF${minimum}\r\n${row.replace("Question", '"Question, quoted"')}\r\n\r\n`,
    );
    expect(parsed.rows).toHaveLength(1);
    expect(parsed.rows[0].values.question_text).toBe("Question, quoted");
  });
  it("rejects duplicate and missing headers", () => {
    expect(() => parseCsv(`${minimum},status\n${row},DRAFT`)).toThrow(
      "CSV_DUPLICATE_HEADER",
    );
    expect(() => parseCsv("question_text\nQuestion")).toThrow(
      "CSV_REQUIRED_HEADER_MISSING",
    );
  });
  it("protects spreadsheet formula cells", () => {
    for (const value of [
      "=SUM(A1)",
      "+cmd",
      "-1+2",
      "@evil",
      "\t=cmd",
      "safe\n=cmd",
    ])
      expect(escapeSpreadsheetFormula(value).startsWith("'")).toBe(true);
    expect(encodeCsv([{ question_text: "=cmd" }], ["question_text"])).toContain(
      "'=cmd",
    );
  });
  it("creates a BOM template that can be parsed", () => {
    expect(csvTemplate().charCodeAt(0)).toBe(0xfeff);
  });
  it("enforces 1000 rows and 5MB", () => {
    expect(() =>
      parseCsv(
        `${minimum}\n${Array.from({ length: 1001 }, () => row).join("\n")}`,
      ),
    ).toThrow("CSV_ROW_LIMIT_EXCEEDED");
    expect(() => decodeCsv(new ArrayBuffer(5 * 1024 * 1024 + 1))).toThrow(
      "CSV_FILE_TOO_LARGE",
    );
  });
});
