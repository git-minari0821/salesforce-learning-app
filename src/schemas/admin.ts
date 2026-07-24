import { z } from "zod";

const slug = z
  .string()
  .min(2)
  .max(100)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const nullableInt = (minimum: number, maximum: number) =>
  z.preprocess(
    (value) =>
      value === "" || value === undefined || value === null
        ? null
        : Number(value),
    z.number().int().min(minimum).max(maximum).nullable(),
  );
export const certificationInputSchema = z
  .object({
    slug,
    name: z.string().min(1).max(200),
    description: z.string().max(2000).optional().default(""),
    isPublished: z.boolean(),
    sortOrder: z.number().int().min(0).max(9999),
    examDurationMinutes: nullableInt(1, 600),
    examQuestionCount: nullableInt(1, 500),
    passingScorePercent: nullableInt(1, 100),
    officialUrl: z.union([z.url(), z.literal("")]).default(""),
    trailheadUrl: z
      .union([z.url(), z.literal("")])
      .optional()
      .default(""),
    outlineVerifiedAt: z.string().default(""),
    releaseName: z.string().max(100).optional().default(""),
    updateMemo: z.string().max(2000).optional().default(""),
    showUpdateBadge: z.boolean().optional().default(false),
    mockExamEnabled: z.boolean().default(false),
  })
  .superRefine((value, context) => {
    if (
      value.mockExamEnabled &&
      (value.examDurationMinutes === null ||
        value.examQuestionCount === null ||
        value.passingScorePercent === null)
    )
      context.addIssue({
        code: "custom",
        path: ["mockExamEnabled"],
        message: "模試を有効にするには時間・問題数・合格基準が必要です。",
      });
  });
export const categoryInputSchema = z.object({
  certificationId: z.string().min(1),
  slug,
  name: z.string().min(1).max(200),
  description: z.string().max(2000).optional().default(""),
  isPublished: z.boolean(),
  sortOrder: z.number().int().min(0).max(9999),
  examWeightPercent: nullableInt(0, 100),
  outlineVerifiedAt: z.string().default(""),
});

const choiceSchema = z.object({
  choiceText: z.string().min(1).max(2000),
  isCorrect: z.boolean(),
  explanation: z.string().max(4000).optional().default(""),
  sortOrder: z.number().int().min(1).max(8),
});
export const questionInputSchema = z
  .object({
    certificationId: z.string().min(1),
    categoryId: z.string().min(1),
    questionText: z.string().min(1).max(10000),
    questionType: z.enum(["SINGLE", "MULTIPLE"]),
    correctChoiceCount: z.number().int().min(1).max(8),
    difficulty: z.enum(["EASY", "MEDIUM", "HARD"]),
    explanation: z.string().max(20000),
    sourceUrl: z
      .union([z.url(), z.literal("")])
      .optional()
      .default(""),
    sourceNote: z.string().max(4000).optional().default(""),
    verifiedAt: z.string().optional().default(""),
    status: z.enum(["DRAFT", "IN_REVIEW", "PUBLISHED", "ARCHIVED"]),
    tags: z.array(z.string().min(1).max(50)).max(20),
    choices: z.array(choiceSchema).min(2).max(8),
    version: z.number().int().min(1).optional(),
    isMockExamEligible: z.boolean().default(false),
    mockExamWeight: z.number().int().min(1).max(100).default(1),
  })
  .superRefine((value, context) => {
    const correct = value.choices.filter(({ isCorrect }) => isCorrect).length;
    if (value.questionType === "SINGLE" && correct !== 1)
      context.addIssue({
        code: "custom",
        path: ["choices"],
        message: "単一選択の正解は1件です。",
      });
    if (value.questionType === "MULTIPLE" && correct < 2)
      context.addIssue({
        code: "custom",
        path: ["choices"],
        message: "複数選択の正解は2件以上です。",
      });
    if (correct !== value.correctChoiceCount)
      context.addIssue({
        code: "custom",
        path: ["correctChoiceCount"],
        message: "正解数が一致しません。",
      });
    if (
      value.status === "PUBLISHED" &&
      (!value.explanation.trim() ||
        (!value.sourceUrl && !value.sourceNote.trim()))
    )
      context.addIssue({
        code: "custom",
        path: ["status"],
        message: "公開には総合解説と出典が必要です。",
      });
  });

export type CertificationInput = z.infer<typeof certificationInputSchema>;
export type CategoryInput = z.infer<typeof categoryInputSchema>;
export type QuestionInput = z.infer<typeof questionInputSchema>;
