export const CSV_MAX_BYTES = 5 * 1024 * 1024;
export const CSV_MAX_ROWS = 1000;

const baseHeaders = [
  "certification_slug",
  "category_slug",
  "question_text",
  "question_type",
  "correct_choice_count",
  "difficulty",
  "explanation",
  "status",
  "source_url",
  "source_note",
  "verified_at",
  "tags",
  "generation_source",
];
export const csvHeaders = [
  ...baseHeaders,
  ...Array.from({ length: 8 }, (_, index) => [
    `choice_${index + 1}_text`,
    `choice_${index + 1}_correct`,
    `choice_${index + 1}_explanation`,
  ]).flat(),
];
export const requiredCsvHeaders = [
  "certification_slug",
  "category_slug",
  "question_text",
  "question_type",
  "correct_choice_count",
  "difficulty",
  "explanation",
  "status",
  "choice_1_text",
  "choice_1_correct",
  "choice_1_explanation",
  "choice_2_text",
  "choice_2_correct",
  "choice_2_explanation",
];

export type CsvRecord = Record<string, string>;
export type CsvParseResult = {
  headers: string[];
  rows: { line: number; values: CsvRecord }[];
};

export function parseCsv(text: string): CsvParseResult {
  const input = text.replace(/^\uFEFF/, "");
  if (input.includes("\0")) throw new Error("CSV_CONTENT_INVALID");
  const records: string[][] = [];
  let record: string[] = [],
    field = "",
    quoted = false;
  for (let index = 0; index < input.length; index++) {
    const char = input[index];
    if (quoted) {
      if (char === '"' && input[index + 1] === '"') {
        field += '"';
        index++;
      } else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"' && field === "") quoted = true;
    else if (char === ",") {
      record.push(field);
      field = "";
    } else if (char === "\n") {
      record.push(field.replace(/\r$/, ""));
      records.push(record);
      record = [];
      field = "";
    } else field += char;
  }
  if (quoted) throw new Error("CSV_QUOTE_UNCLOSED");
  if (field || record.length) {
    record.push(field.replace(/\r$/, ""));
    records.push(record);
  }
  const nonEmpty = records.filter((row) => row.some((value) => value.trim()));
  if (!nonEmpty.length) throw new Error("CSV_EMPTY");
  const headers = nonEmpty[0].map((header) => header.trim());
  const duplicate = headers.find(
    (header, index) => headers.indexOf(header) !== index,
  );
  if (duplicate) throw new Error(`CSV_DUPLICATE_HEADER:${duplicate}`);
  const missing = requiredCsvHeaders.filter(
    (header) => !headers.includes(header),
  );
  if (missing.length)
    throw new Error(`CSV_REQUIRED_HEADER_MISSING:${missing.join("|")}`);
  const data = nonEmpty.slice(1);
  if (data.length > CSV_MAX_ROWS) throw new Error("CSV_ROW_LIMIT_EXCEEDED");
  return {
    headers,
    rows: data.map((values, index) => ({
      line: index + 2,
      values: Object.fromEntries(
        headers.map((header, column) => [header, values[column] ?? ""]),
      ),
    })),
  };
}

export function decodeCsv(bytes: ArrayBuffer) {
  if (bytes.byteLength > CSV_MAX_BYTES) throw new Error("CSV_FILE_TOO_LARGE");
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new Error("CSV_ENCODING_INVALID");
  }
}

export function escapeSpreadsheetFormula(value: string) {
  return /^[=+\-@\t\r\n]/.test(value) || /[\r\n][=+\-@\t]/.test(value)
    ? `'${value}`
    : value;
}

export function encodeCsv(records: CsvRecord[], headers = csvHeaders) {
  const cell = (raw: string) => {
    const value = escapeSpreadsheetFormula(raw ?? "");
    return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
  };
  return `\uFEFF${[headers, ...records.map((record) => headers.map((header) => record[header] ?? ""))].map((row) => row.map(cell).join(",")).join("\r\n")}\r\n`;
}

export function csvTemplate() {
  return encodeCsv(
    [],
    csvHeaders.filter((header) => header !== "generation_source"),
  );
}

export function parseCsvBoolean(value: string) {
  const normalized = value.trim().toLowerCase();
  if (["true", "1", "yes", "y", "on", "はい", "○"].includes(normalized))
    return true;
  if (["false", "0", "no", "n", "off", "いいえ", "×"].includes(normalized))
    return false;
  return undefined;
}
