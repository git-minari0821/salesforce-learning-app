import { NextResponse } from "next/server";
import { getActiveActor } from "@/lib/permissions";
import { questionFeedbackSchema } from "@/schemas/question-feedback";
import {
  createQuestionFeedback,
  QuestionFeedbackError,
} from "@/services/question-feedback-service";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const actor = await getActiveActor();
  if (!actor)
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const parsed = questionFeedbackSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success)
    return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  try {
    return NextResponse.json(
      await createQuestionFeedback(actor.id, parsed.data),
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof QuestionFeedbackError)
      return NextResponse.json(
        { error: error.code },
        { status: error.code === "DUPLICATE" ? 409 : 403 },
      );
    throw error;
  }
}
