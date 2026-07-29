import { z } from "zod";

export const questionFeedbackSchema = z.object({
  questionId: z.string().min(1).max(100),
  answerId: z.string().min(1).max(100),
  reason: z.enum([
    "POSSIBLE_WRONG_ANSWER",
    "UNCLEAR_EXPLANATION",
    "AMBIGUOUS_QUESTION",
    "UNNATURAL_CHOICES",
    "POSSIBLY_OUTDATED",
    "DUPLICATE",
    "OTHER",
  ]),
  comment: z.string().trim().max(500).optional().default(""),
});

export const feedbackStatusSchema = z.object({
  feedbackId: z.string().min(1).max(100),
  status: z.enum(["PENDING", "INVESTIGATING", "RESOLVED", "REJECTED"]),
  note: z.string().trim().max(500).optional().default(""),
});
