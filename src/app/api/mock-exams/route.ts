import { NextResponse } from "next/server";
import { getActiveActor } from "@/lib/permissions";
import { checkSessionCreateRateLimit } from "@/lib/rate-limit";
import { createMockExamSchema } from "@/schemas/mock-exam";
import {
  createMockExamSession,
  MockExamError,
} from "@/services/mock-exam-service";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const actor = await getActiveActor();
  if (!actor)
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const rate = await checkSessionCreateRateLimit(actor.id);
  if (!rate.allowed)
    return NextResponse.json(
      { error: "RATE_LIMITED" },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      },
    );
  const parsed = createMockExamSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success)
    return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  try {
    return NextResponse.json(
      await createMockExamSession(
        actor.id,
        parsed.data.certificationId,
        parsed.data.mode,
      ),
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof MockExamError)
      return NextResponse.json(
        { error: error.code, details: error.details },
        {
          status:
            error.code === "NOT_FOUND"
              ? 404
              : error.code === "INSUFFICIENT_QUESTIONS"
                ? 422
                : 400,
        },
      );
    throw error;
  }
}
