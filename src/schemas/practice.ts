import { z } from "zod";

export const createPracticeSessionSchema = z.object({
  certificationId: z.string().min(1),
  categoryIds: z.array(z.string().min(1)).max(50).default([]),
  target: z.enum(["ALL", "UNANSWERED", "INCORRECT", "FAVORITE"]),
  order: z.enum(["RANDOM", "SEQUENTIAL"]),
  count: z.number().int().min(1).max(100),
});

export type CreatePracticeSessionInput = z.infer<
  typeof createPracticeSessionSchema
>;

export const submitAnswerSchema = z.object({
  practiceSessionQuestionId: z.string().min(1),
  selectedChoiceIds: z.array(z.string().min(1)).min(1).max(20),
  responseTimeMs: z.number().int().min(0).max(3_600_000).optional(),
});

export type SubmitAnswerInput = z.infer<typeof submitAnswerSchema>;

export const createReviewSessionSchema = z
  .object({
    certificationId: z.string().min(1),
    questionIds: z.array(z.string().min(1)).min(1).max(100),
    target: z.enum(["INCORRECT", "FAVORITE", "SELECTED"]),
    mockExamSessionId: z.string().min(1).optional(),
    masteryMode: z.boolean().optional().default(false),
  })
  .superRefine((value, context) => {
    if (value.target === "SELECTED" && !value.mockExamSessionId)
      context.addIssue({
        code: "custom",
        path: ["mockExamSessionId"],
        message: "模試セッションが必要です。",
      });
  });

export type CreateReviewSessionInput = z.infer<
  typeof createReviewSessionSchema
>;
