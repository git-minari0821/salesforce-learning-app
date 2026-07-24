import { z } from "zod";

export const phase22ReviewDecisionSchema = z.object({
  questionId: z.string().min(1),
  version: z.number().int().min(1),
  decision: z.enum(["ACCEPTED", "NEEDS_REVISION", "ON_HOLD", "EXCLUDED"]),
  note: z.string().max(2000).default(""),
});

export const phase22PublishSchema = z.object({
  items: z
    .array(
      z.object({
        questionId: z.string().min(1),
        version: z.number().int().min(1),
      }),
    )
    .min(1)
    .max(97)
    .superRefine((items, context) => {
      if (
        new Set(items.map(({ questionId }) => questionId)).size !== items.length
      )
        context.addIssue({
          code: "custom",
          message: "対象Question IDが重複しています。",
        });
    }),
});

export type Phase22ReviewDecisionInput = z.infer<
  typeof phase22ReviewDecisionSchema
>;
export type Phase22PublishInput = z.infer<typeof phase22PublishSchema>;
