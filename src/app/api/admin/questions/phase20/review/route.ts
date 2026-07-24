import { NextResponse } from "next/server";
import { getActiveActor } from "@/lib/permissions";
import {
  phase22PublishSchema,
  phase22ReviewDecisionSchema,
} from "@/schemas/phase22-review";
import {
  Phase22ReviewError,
  publishPhase22Questions,
  setPhase22ReviewDecision,
} from "@/services/phase22-review-service";

function statusFor(error: Phase22ReviewError) {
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
  const parsed = phase22ReviewDecisionSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success)
    return NextResponse.json({ error: "BAD_REQUEST" }, { status: 400 });
  try {
    return NextResponse.json(
      await setPhase22ReviewDecision(actor, parsed.data),
    );
  } catch (error) {
    if (error instanceof Phase22ReviewError)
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
  const parsed = phase22PublishSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success)
    return NextResponse.json({ error: "BAD_REQUEST" }, { status: 400 });
  try {
    return NextResponse.json(await publishPhase22Questions(actor, parsed.data));
  } catch (error) {
    if (error instanceof Phase22ReviewError)
      return NextResponse.json(
        { error: error.code },
        { status: statusFor(error) },
      );
    throw error;
  }
}
