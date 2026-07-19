import { NextResponse } from "next/server";
import { getActiveActor } from "@/lib/permissions";
import { submitMockExamSchema } from "@/schemas/mock-exam";
import { MockExamError, submitMockExam } from "@/services/mock-exam-service";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ sessionId: string }> },
) {
  const actor = await getActiveActor();
  if (!actor)
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const parsed = submitMockExamSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success)
    return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  try {
    return NextResponse.json(
      await submitMockExam(
        actor.id,
        (await params).sessionId,
        parsed.data.version,
      ),
    );
  } catch (error) {
    if (error instanceof MockExamError)
      return NextResponse.json(
        { error: error.code },
        {
          status:
            error.code === "NOT_FOUND"
              ? 404
              : error.code === "ALREADY_SUBMITTED" ||
                  error.code === "VERSION_CONFLICT"
                ? 409
                : 400,
        },
      );
    throw error;
  }
}
