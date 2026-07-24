import { NextResponse } from "next/server";
import { getActiveActor } from "@/lib/permissions";
import {
  phase24PreviewSchema,
  phase24ReviewDecisionSchema,
} from "@/schemas/phase24-review";
import {
  Phase24ReviewError,
  previewPhase24Publication,
  setPhase24ReviewDecision,
} from "@/services/phase24-review-service";

function statusFor(error: Phase24ReviewError) {
  if (error.code === "FORBIDDEN") return 403;
  if (error.code === "NOT_FOUND") return 404;
  if (error.code === "VERSION_CONFLICT") return 409;
  return 400;
}

export async function PUT(request: Request) {
  const actor = await getActiveActor();
  if (!actor)
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  if (actor.role !== "ADMIN")
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  const parsed = phase24ReviewDecisionSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success)
    return NextResponse.json({ error: "BAD_REQUEST" }, { status: 400 });
  try {
    return NextResponse.json(
      await setPhase24ReviewDecision(actor, parsed.data),
    );
  } catch (error) {
    if (error instanceof Phase24ReviewError)
      return NextResponse.json(
        { error: error.code },
        { status: statusFor(error) },
      );
    throw error;
  }
}

export async function POST(request: Request) {
  const actor = await getActiveActor();
  if (!actor)
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  if (actor.role !== "ADMIN")
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  const parsed = phase24PreviewSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success)
    return NextResponse.json({ error: "BAD_REQUEST" }, { status: 400 });
  try {
    return NextResponse.json(
      await previewPhase24Publication(actor, parsed.data),
    );
  } catch (error) {
    if (error instanceof Phase24ReviewError)
      return NextResponse.json(
        { error: error.code },
        { status: statusFor(error) },
      );
    throw error;
  }
}
