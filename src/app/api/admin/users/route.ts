import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getActiveActor } from "@/lib/permissions";
import { updateManagedUserSchema } from "@/schemas/user-admin";
import {
  updateManagedUser,
  UserAdminError,
} from "@/services/user-admin-service";

export const runtime = "nodejs";
const statuses: Record<string, number> = {
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  SELF_CHANGE_FORBIDDEN: 409,
  LAST_ACTIVE_ADMIN: 409,
  VERSION_CONFLICT: 409,
  NO_CHANGES: 400,
};

export async function PUT(request: Request) {
  const actor = await getActiveActor();
  if (!actor)
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  if (actor.role !== "ADMIN")
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  const parsed = updateManagedUserSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success)
    return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  try {
    return NextResponse.json(
      await updateManagedUser(actor, {
        ...parsed.data,
        requestId: request.headers.get("x-request-id") ?? randomUUID(),
      }),
    );
  } catch (error) {
    if (error instanceof UserAdminError)
      return NextResponse.json(
        { error: error.code },
        { status: statuses[error.code] ?? 400 },
      );
    return NextResponse.json({ error: "UPDATE_FAILED" }, { status: 500 });
  }
}
