import { z } from "zod";

export const createMockExamSchema = z.object({
  certificationId: z.string().min(1).max(100),
  mode: z
    .enum(["FULL", "QUICK", "WEAK_CATEGORY", "UNANSWERED", "LAST_INCORRECT"])
    .default("FULL"),
});

export const saveMockExamAnswerSchema = z.object({
  sessionQuestionId: z.string().min(1).max(100),
  selectedChoiceIds: z.array(z.string().min(1).max(100)).max(8),
  isMarked: z.boolean(),
  version: z.number().int().min(1),
});

export const submitMockExamSchema = z.object({
  version: z.number().int().min(1),
});

export type SaveMockExamAnswerInput = z.infer<typeof saveMockExamAnswerSchema>;
