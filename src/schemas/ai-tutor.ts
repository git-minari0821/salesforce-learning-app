import { z } from "zod";

export const aiTutorRequestSchema = z.object({
  answerId: z.string().min(1).max(100),
  questionId: z.string().min(1).max(100),
  question: z
    .string()
    .trim()
    .min(1, "質問を入力してください")
    .max(1000, "質問は1000文字以内です"),
});
export type AiTutorRequest = z.infer<typeof aiTutorRequestSchema>;
