import { NextResponse } from "next/server";
import { getActiveActor } from "@/lib/permissions";
import { questionInputSchema } from "@/schemas/admin";
import {
  AdminServiceError,
  archiveAdminQuestion,
  updateAdminQuestion,
} from "@/services/admin-service";

const errorResponse = (error: unknown) =>
  error instanceof AdminServiceError
    ? NextResponse.json(
        { error: { code: error.code } },
        {
          status:
            error.code === "FORBIDDEN" || error.code === "PUBLISH_FORBIDDEN"
              ? 403
              : error.code === "NOT_FOUND"
                ? 404
                : error.code === "VERSION_CONFLICT"
                  ? 409
                  : 400,
        },
      )
    : null;
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ questionId: string }> },
) {
  const actor = await getActiveActor();
  if (!actor)
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED" } },
      { status: 401 },
    );
  if (actor.role !== "EDITOR" && actor.role !== "ADMIN")
    return NextResponse.json({ error: { code: "FORBIDDEN" } }, { status: 403 });
  const parsed = questionInputSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success)
    return NextResponse.json(
      { error: { code: "BAD_REQUEST" } },
      { status: 400 },
    );
  try {
    return NextResponse.json(
      await updateAdminQuestion(actor, (await params).questionId, parsed.data),
    );
  } catch (error) {
    const response = errorResponse(error);
    if (response) return response;
    throw error;
  }
}
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ questionId: string }> },
) {
  const actor = await getActiveActor();
  if (!actor)
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED" } },
      { status: 401 },
    );
  if (actor.role !== "ADMIN")
    return NextResponse.json({ error: { code: "FORBIDDEN" } }, { status: 403 });
  try {
    await archiveAdminQuestion(actor, (await params).questionId);
    return NextResponse.json({ archived: true });
  } catch (error) {
    const response = errorResponse(error);
    if (response) return response;
    throw error;
  }
}
