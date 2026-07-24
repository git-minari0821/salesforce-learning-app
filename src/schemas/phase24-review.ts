import { z } from "zod";

export const phase24ReviewDecisionSchema = z.object({
  questionId: z.string().min(1),
  version: z.number().int().min(1),
  decision: z.enum(["ACCEPTED", "NEEDS_REVISION", "ON_HOLD", "EXCLUDED"]),
  note: z.string().max(2000).default(""),
});

export const phase24PreviewSchema = z.object({
  items: z
    .array(
      z.object({
        questionId: z.string().min(1),
        version: z.number().int().min(1),
      }),
    )
    .min(1)
    .max(30)
    .refine(
      (items) =>
        new Set(items.map(({ questionId }) => questionId)).size ===
        items.length,
      "Question IDが重複しています。",
    ),
});

export type Phase24ReviewDecisionInput = z.infer<
  typeof phase24ReviewDecisionSchema
>;
export type Phase24PreviewInput = z.infer<typeof phase24PreviewSchema>;
