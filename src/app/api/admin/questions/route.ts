import { NextResponse } from "next/server";
import { getActiveActor } from "@/lib/permissions";
import { questionInputSchema } from "@/schemas/admin";
import {
  AdminServiceError,
  createAdminQuestion,
} from "@/services/admin-service";

export async function POST(request: Request) {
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
      { error: { code: "BAD_REQUEST", issues: parsed.error.issues } },
      { status: 400 },
    );
  try {
    const result = await createAdminQuestion(actor, parsed.data);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof AdminServiceError)
      return NextResponse.json(
        { error: { code: error.code } },
        {
          status:
            error.code === "FORBIDDEN" || error.code === "PUBLISH_FORBIDDEN"
              ? 403
              : 400,
        },
      );
    throw error;
  }
}
