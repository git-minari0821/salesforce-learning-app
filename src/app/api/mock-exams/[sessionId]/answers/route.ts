import { NextResponse } from "next/server";
import { getActiveActor } from "@/lib/permissions";
import { saveMockExamAnswerSchema } from "@/schemas/mock-exam";
import {
  MockExamError,
  saveMockExamAnswer,
} from "@/services/mock-exam-service";

export const runtime = "nodejs";
const statusFor = (code: string) =>
  code === "NOT_FOUND"
    ? 404
    : code === "VERSION_CONFLICT" ||
        code === "ALREADY_SUBMITTED" ||
        code === "EXAM_EXPIRED"
      ? 409
      : 400;

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ sessionId: string }> },
) {
  const actor = await getActiveActor();
  if (!actor)
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const parsed = saveMockExamAnswerSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success)
    return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  try {
    return NextResponse.json(
      await saveMockExamAnswer(actor.id, (await params).sessionId, parsed.data),
    );
  } catch (error) {
    if (error instanceof MockExamError)
      return NextResponse.json(
        { error: error.code },
        { status: statusFor(error.code) },
      );
    throw error;
  }
}
