import type { UserRole } from "@/generated/prisma/enums";

export const canEditQuestion = (role: UserRole) =>
  role === "EDITOR" || role === "ADMIN";
export const canPublishQuestion = (role: UserRole) => role === "ADMIN";
export const canManageUsers = (role: UserRole) => role === "ADMIN";
