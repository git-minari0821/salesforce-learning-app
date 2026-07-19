import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import type { Actor } from "@/lib/permissions";
import type {
  UpdateManagedUserInput,
  UserListQuery,
} from "@/schemas/user-admin";

export class UserAdminError extends Error {
  constructor(public readonly code: string) {
    super(code);
    this.name = "UserAdminError";
  }
}
function assertAdmin(actor: Actor) {
  if (!actor.isActive || actor.role !== "ADMIN")
    throw new UserAdminError("FORBIDDEN");
}

export async function listManagedUsers(actor: Actor, filters: UserListQuery) {
  assertAdmin(actor);
  const take = 50;
  const where: Prisma.UserWhereInput = {
    OR: filters.q
      ? [
          { name: { contains: filters.q, mode: "insensitive" } },
          { email: { contains: filters.q, mode: "insensitive" } },
        ]
      : undefined,
    role: filters.role,
    isActive:
      filters.active === undefined ? undefined : filters.active === "true",
  };
  const total = await db.user.count({ where });
  const pages = Math.max(1, Math.ceil(total / take));
  const page = Math.min(filters.page, pages);
  const items = await db.user.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    skip: (page - 1) * take,
    take,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      lastLoginAt: true,
      createdAt: true,
      version: true,
      roleChangesReceived: {
        orderBy: { createdAt: "desc" },
        take: 20,
        select: {
          id: true,
          actionType: true,
          previousRole: true,
          newRole: true,
          previousIsActive: true,
          newIsActive: true,
          note: true,
          createdAt: true,
          actor: { select: { name: true } },
        },
      },
    },
  });
  return { items, total, page, pages };
}

function actionType(
  previousRole: "USER" | "EDITOR" | "ADMIN",
  nextRole: "USER" | "EDITOR" | "ADMIN",
  previousActive: boolean,
  nextActive: boolean,
) {
  if (previousActive && !nextActive) return "USER_DISABLED" as const;
  if (!previousActive && nextActive) return "USER_ENABLED" as const;
  if (previousRole !== "ADMIN" && nextRole === "ADMIN")
    return "ADMIN_PROMOTED" as const;
  if (previousRole === "ADMIN" && nextRole !== "ADMIN")
    return "ADMIN_DEMOTED" as const;
  return "ROLE_CHANGED" as const;
}

export async function updateManagedUser(
  actor: Actor,
  input: UpdateManagedUserInput,
) {
  assertAdmin(actor);
  if (actor.id === input.userId)
    throw new UserAdminError("SELF_CHANGE_FORBIDDEN");
  return db.$transaction(
    async (tx) => {
      const target = await tx.user.findUnique({
        where: { id: input.userId },
        select: { id: true, role: true, isActive: true, version: true },
      });
      if (!target) throw new UserAdminError("NOT_FOUND");
      if (target.version !== input.version)
        throw new UserAdminError("VERSION_CONFLICT");
      const removesActiveAdmin =
        target.role === "ADMIN" &&
        target.isActive &&
        (input.role !== "ADMIN" || !input.isActive);
      if (removesActiveAdmin) {
        const activeAdmins = await tx.user.count({
          where: { role: "ADMIN", isActive: true },
        });
        if (activeAdmins <= 1) throw new UserAdminError("LAST_ACTIVE_ADMIN");
      }
      if (target.role === input.role && target.isActive === input.isActive)
        throw new UserAdminError("NO_CHANGES");
      const updated = await tx.user.updateMany({
        where: { id: target.id, version: target.version },
        data: {
          role: input.role,
          isActive: input.isActive,
          updatedById: actor.id,
          version: { increment: 1 },
        },
      });
      if (!updated.count) throw new UserAdminError("VERSION_CONFLICT");
      await tx.userRoleChangeLog.create({
        data: {
          actorUserId: actor.id,
          targetUserId: target.id,
          actionType: actionType(
            target.role,
            input.role,
            target.isActive,
            input.isActive,
          ),
          previousRole: target.role,
          newRole: input.role,
          previousIsActive: target.isActive,
          newIsActive: input.isActive,
          note: input.note || null,
          requestId: input.requestId || null,
        },
      });
      if (!input.isActive)
        await tx.session.deleteMany({ where: { userId: target.id } });
      return { id: target.id, version: target.version + 1 };
    },
    { isolationLevel: "Serializable" },
  );
}
