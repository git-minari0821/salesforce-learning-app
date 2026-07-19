import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import type { UserRole } from "@/generated/prisma/enums";
export {
  canEditQuestion,
  canManageUsers,
  canPublishQuestion,
} from "@/lib/role-permissions";
import { canEditQuestion, canManageUsers } from "@/lib/role-permissions";

export type Actor = {
  id: string;
  name: string | null;
  email: string | null;
  role: UserRole;
  isActive: boolean;
  version: number;
};
export type ManagementActor = Actor & { role: "EDITOR" | "ADMIN" };
export async function getActiveActor(): Promise<Actor | null> {
  const session = await auth();
  if (!session?.user?.id) return null;
  return db.user.findFirst({
    where: { id: session.user.id, isActive: true },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      version: true,
    },
  });
}

export async function requireActiveUser() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const actor = await db.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      version: true,
    },
  });
  if (!actor?.isActive) redirect("/login?error=AccountDisabled");
  return actor;
}

export const requireUser = requireActiveUser;

export async function requireEditorOrAdmin(): Promise<ManagementActor> {
  const user = await requireActiveUser();
  if (!canEditQuestion(user.role)) redirect("/forbidden");
  return user as ManagementActor;
}

export async function requireAdmin() {
  const user = await requireActiveUser();
  if (!canManageUsers(user.role)) redirect("/forbidden");
  return user;
}
