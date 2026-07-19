import { db } from "@/lib/db";
import {
  parseCsvBoolean,
  type CsvParseResult,
  type CsvRecord,
} from "@/lib/csv";
import { questionInputSchema, type QuestionInput } from "@/schemas/admin";
import type { AdminActor } from "@/services/admin-service";

export type CsvRowError = { line: number; field: string; message: string };
export type ValidCsvRow = { line: number; input: QuestionInput };
export type CsvValidation = { valid: ValidCsvRow[]; errors: CsvRowError[] };

function assertAdmin(actor: AdminActor) {
  if (actor.role !== "ADMIN") throw new Error("FORBIDDEN");
}
function error(line: number, field: string, message: string): CsvRowError {
  return { line, field, message };
}

export async function validateCsvRows(
  actor: AdminActor,
  parsed: CsvParseResult,
): Promise<CsvValidation> {
  assertAdmin(actor);
  const [certifications, categories] = await Promise.all([
    db.certification.findMany({ select: { id: true, slug: true } }),
    db.category.findMany({
      select: { id: true, slug: true, certificationId: true },
    }),
  ]);
  const valid: ValidCsvRow[] = [],
    errors: CsvRowError[] = [];
  for (const row of parsed.rows) {
    const values = row.values;
    const before = errors.length;
    const certification = certifications.find(
      (item) => item.slug === values.certification_slug.trim(),
    );
    if (!certification)
      errors.push(error(row.line, "certification_slug", "資格が存在しません"));
    const category =
      certification &&
      categories.find(
        (item) =>
          item.slug === values.category_slug.trim() &&
          item.certificationId === certification.id,
      );
    if (!category)
      errors.push(
        error(
          row.line,
          "category_slug",
          "指定資格に属するカテゴリが存在しません",
        ),
      );
    const choices = [];
    let gap = false;
    for (let index = 1; index <= 8; index++) {
      const text = (values[`choice_${index}_text`] ?? "").trim();
      const correctRaw = values[`choice_${index}_correct`] ?? "";
      const explanation = (values[`choice_${index}_explanation`] ?? "").trim();
      if (!text && !correctRaw.trim() && !explanation) {
        if (choices.length) gap = true;
        continue;
      }
      if (gap)
        errors.push(
          error(
            row.line,
            `choice_${index}_text`,
            "選択肢の順序に空きがあります",
          ),
        );
      const correct = parseCsvBoolean(correctRaw);
      if (!text)
        errors.push(
          error(row.line, `choice_${index}_text`, "選択肢文は必須です"),
        );
      if (correct === undefined)
        errors.push(
          error(
            row.line,
            `choice_${index}_correct`,
            "trueまたはfalseとして解釈できません",
          ),
        );
      choices.push({
        choiceText: text,
        isCorrect: correct ?? false,
        explanation,
        sortOrder: index,
      });
    }
    if (choices.length < 2)
      errors.push(error(row.line, "choices", "選択肢は2件以上必要です"));
    const verified = values.verified_at?.trim() ?? "";
    if (
      verified &&
      (!/^\d{4}-\d{2}-\d{2}$/.test(verified) ||
        Number.isNaN(new Date(`${verified}T00:00:00Z`).getTime()))
    )
      errors.push(
        error(
          row.line,
          "verified_at",
          "YYYY-MM-DD形式の有効な日付を指定してください",
        ),
      );
    const sourceUrl = values.source_url?.trim() ?? "";
    if (sourceUrl) {
      try {
        const url = new URL(sourceUrl);
        if (!["http:", "https:"].includes(url.protocol)) throw new Error();
      } catch {
        errors.push(
          error(row.line, "source_url", "有効なHTTP(S) URLを指定してください"),
        );
      }
    }
    if (!values.question_text?.trim())
      errors.push(error(row.line, "question_text", "問題文は必須です"));
    if (!values.explanation?.trim())
      errors.push(error(row.line, "explanation", "総合解説は必須です"));
    const raw = {
      certificationId: certification?.id ?? "",
      categoryId: category?.id ?? "",
      questionText: values.question_text?.trim() ?? "",
      questionType: values.question_type?.trim().toUpperCase(),
      correctChoiceCount: Number(values.correct_choice_count),
      difficulty: values.difficulty?.trim().toUpperCase(),
      explanation: values.explanation?.trim() ?? "",
      sourceUrl,
      sourceNote: values.source_note?.trim() ?? "",
      verifiedAt: verified,
      status: values.status?.trim().toUpperCase(),
      tags: (values.tags ?? "")
        .split("|")
        .map((tag) => tag.trim())
        .filter(Boolean),
      choices,
    };
    const checked = questionInputSchema.safeParse(raw);
    if (!checked.success)
      for (const issue of checked.error.issues)
        errors.push(
          error(row.line, String(issue.path[0] ?? "row"), issue.message),
        );
    if (errors.length === before && checked.success)
      valid.push({ line: row.line, input: checked.data });
  }
  return { valid, errors };
}

async function createCsvQuestion(
  client: typeof db,
  actor: AdminActor,
  input: QuestionInput,
) {
  return client.question.create({
    data: {
      certificationId: input.certificationId,
      categoryId: input.categoryId,
      questionText: input.questionText,
      questionType: input.questionType,
      correctChoiceCount: input.correctChoiceCount,
      difficulty: input.difficulty,
      explanation: input.explanation,
      sourceUrl: input.sourceUrl || null,
      sourceNote: input.sourceNote || null,
      verifiedAt: input.verifiedAt
        ? new Date(`${input.verifiedAt}T00:00:00Z`)
        : null,
      generationSource: "CSV",
      generatedAt: null,
      aiModel: null,
      generationPromptVersion: null,
      status: input.status,
      reviewedAt: null,
      reviewedById: null,
      createdById: actor.id,
      updatedById: actor.id,
      choices: { create: input.choices },
      tags: {
        create: input.tags.map((name) => ({
          tag: { connectOrCreate: { where: { name }, create: { name } } },
        })),
      },
    },
    select: { id: true },
  });
}

export async function importCsvRows(
  actor: AdminActor,
  validation: CsvValidation,
  mode: "VALID_ONLY" | "ATOMIC",
) {
  assertAdmin(actor);
  if (mode === "ATOMIC" && validation.errors.length)
    return { saved: [], errors: validation.errors, rolledBack: true };
  const saved: { line: number; id: string }[] = [],
    errors = [...validation.errors];
  if (mode === "ATOMIC") {
    const created = await db.$transaction(async (tx) => {
      const results = [];
      for (const row of validation.valid)
        results.push({
          line: row.line,
          ...(await createCsvQuestion(tx as typeof db, actor, row.input)),
        });
      return results;
    });
    saved.push(...created);
  } else {
    for (const row of validation.valid) {
      try {
        saved.push({
          line: row.line,
          ...(await createCsvQuestion(db, actor, row.input)),
        });
      } catch {
        errors.push(error(row.line, "row", "データベース登録に失敗しました"));
      }
    }
  }
  return { saved, errors, rolledBack: false };
}

export async function exportQuestionRecords(
  actor: AdminActor,
  filters: {
    q?: string;
    certificationId?: string;
    categoryId?: string;
    status?: string;
    difficulty?: string;
    ids?: string[];
  },
) {
  assertAdmin(actor);
  const questions = await db.question.findMany({
    where: {
      deletedAt: null,
      id: filters.ids?.length ? { in: filters.ids.slice(0, 1000) } : undefined,
      questionText: filters.q
        ? { contains: filters.q.slice(0, 200), mode: "insensitive" }
        : undefined,
      certificationId: filters.certificationId || undefined,
      categoryId: filters.categoryId || undefined,
      status: (filters.status || undefined) as
        QuestionInput["status"] | undefined,
      difficulty: (filters.difficulty || undefined) as
        QuestionInput["difficulty"] | undefined,
    },
    orderBy: { createdAt: "asc" },
    include: {
      certification: { select: { slug: true } },
      category: { select: { slug: true } },
      choices: { orderBy: { sortOrder: "asc" } },
      tags: { include: { tag: { select: { name: true } } } },
    },
  });
  return questions.map((question): CsvRecord => {
    const record: CsvRecord = {
      certification_slug: question.certification.slug,
      category_slug: question.category.slug,
      question_text: question.questionText,
      question_type: question.questionType,
      correct_choice_count: String(question.correctChoiceCount),
      difficulty: question.difficulty,
      explanation: question.explanation,
      status: question.status,
      source_url: question.sourceUrl ?? "",
      source_note: question.sourceNote ?? "",
      verified_at: question.verifiedAt?.toISOString().slice(0, 10) ?? "",
      tags: question.tags.map(({ tag }) => tag.name).join("|"),
      generation_source: question.generationSource,
    };
    question.choices.forEach((choice, index) => {
      const number = index + 1;
      record[`choice_${number}_text`] = choice.choiceText;
      record[`choice_${number}_correct`] = String(choice.isCorrect);
      record[`choice_${number}_explanation`] = choice.explanation ?? "";
    });
    return record;
  });
}
