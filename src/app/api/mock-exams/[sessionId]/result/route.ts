import { NextResponse } from "next/server";
import { getActiveActor } from "@/lib/permissions";
import { getMockExamResult, MockExamError } from "@/services/mock-exam-service";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ sessionId: string }> },
) {
  const actor = await getActiveActor();
  if (!actor)
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  try {
    return NextResponse.json(
      await getMockExamResult(actor.id, (await params).sessionId),
    );
  } catch (error) {
    if (error instanceof MockExamError)
      return NextResponse.json(
        { error: error.code },
        { status: error.code === "NOT_FOUND" ? 404 : 400 },
      );
    throw error;
  }
}
