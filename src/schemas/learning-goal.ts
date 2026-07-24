import { z } from "zod";

export const learningGoalSchema = z.object({
  enabled: z.boolean(),
  dailyQuestionTarget: z.number().int().min(1).max(500),
  dailyMinutesTarget: z.number().int().min(1).max(1440).nullable(),
});
