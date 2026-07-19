import { z } from "zod";
import { questionInputSchema } from "@/schemas/admin";

export const AI_PROMPT_VERSION = "salesforce-question-v2-cost-optimized";
export const AI_SOURCE_NOTE = "AI生成。公開前に公式資料で要確認";

export const aiGenerateRequestSchema = z.object({
  certificationId: z.string().min(1),
  categoryId: z.string().min(1),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]),
  questionType: z.enum(["SINGLE", "MULTIPLE", "MIXED"]),
  count: z.number().int().min(1).max(10),
  additionalInstructions: z.string().max(1000).default(""),
});

const generatedChoiceSchema = z.object({
  choiceText: z.string().min(1).max(2000),
  isCorrect: z.boolean(),
  explanation: z.string().min(1).max(4000),
  sortOrder: z.number().int().min(1).max(8),
});

export const generatedQuestionSchema = z.object({
  questionText: z.string().min(1).max(10000),
  questionType: z.enum(["SINGLE", "MULTIPLE"]),
  correctChoiceCount: z.number().int().min(1).max(8),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]),
  explanation: z.string().min(1).max(20000),
  choices: z.array(generatedChoiceSchema).length(4),
  tags: z.array(z.string().min(1).max(50)).max(20),
});

export function validateGeneratedQuestion(
  value: unknown,
  context: { certificationId: string; categoryId: string },
) {
  const generated = generatedQuestionSchema.safeParse(value);
  if (!generated.success)
    return {
      success: false as const,
      error: generated.error.issues[0]?.message ?? "AI出力が不正です",
    };
  const input = questionInputSchema.safeParse({
    ...generated.data,
    certificationId: context.certificationId,
    categoryId: context.categoryId,
    status: "DRAFT",
    sourceUrl: "",
    sourceNote: AI_SOURCE_NOTE,
    verifiedAt: "",
  });
  if (!input.success)
    return {
      success: false as const,
      error: input.error.issues[0]?.message ?? "問題の整合性が不正です",
    };
  return { success: true as const, data: input.data };
}

export const aiDraftSaveSchema = z.object({
  model: z.string().min(1).max(200),
  promptVersion: z.literal(AI_PROMPT_VERSION),
  items: z.array(z.unknown()).min(1).max(10),
  certificationId: z.string().min(1),
  categoryId: z.string().min(1),
});
