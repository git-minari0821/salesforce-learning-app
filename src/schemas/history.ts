import { z } from "zod";

export const historyFilterSchema = z.object({
  period: z.enum(["7", "30", "90", "all"]).default("30"),
  certificationId: z.string().optional().default(""),
  categoryId: z.string().optional().default(""),
  result: z.enum(["all", "correct", "incorrect"]).default("all"),
  page: z.coerce.number().int().min(1).default(1),
});

export type HistoryFilters = z.infer<typeof historyFilterSchema>;
