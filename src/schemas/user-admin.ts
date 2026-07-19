import { z } from "zod";

export const userListQuerySchema = z.object({
  q: z.string().trim().max(200).optional().default(""),
  role: z.enum(["USER", "EDITOR", "ADMIN"]).optional(),
  active: z.enum(["true", "false"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
});

export const updateManagedUserSchema = z.object({
  userId: z.string().min(1).max(100),
  role: z.enum(["USER", "EDITOR", "ADMIN"]),
  isActive: z.boolean(),
  version: z.number().int().min(1),
  note: z.string().trim().max(1000).optional().default(""),
  requestId: z.string().max(200).optional(),
});

export type UserListQuery = z.infer<typeof userListQuerySchema>;
export type UpdateManagedUserInput = z.infer<typeof updateManagedUserSchema>;
