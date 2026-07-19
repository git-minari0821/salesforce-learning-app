import { NextResponse } from "next/server";
import { getActiveActor } from "@/lib/permissions";
import { getSessionQuestion } from "@/services/practice-service";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ sessionId: string; position: string }> },
) {
  const actor = await getActiveActor();
  if (!actor)
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED" } },
      { status: 401 },
    );
  const { sessionId, position: rawPosition } = await params;
  const position = Number(rawPosition);
  if (!Number.isInteger(position) || position < 1)
    return NextResponse.json(
      { error: { code: "BAD_REQUEST" } },
      { status: 400 },
    );
  const item = await getSessionQuestion(actor.id, sessionId, position);
  if (!item)
    return NextResponse.json({ error: { code: "NOT_FOUND" } }, { status: 404 });
  return NextResponse.json({
    session: {
      id: item.practiceSession.id,
      position: item.position,
      total: item.practiceSession._count.questions,
    },
    question: {
      id: item.question.id,
      practiceSessionQuestionId: item.id,
      categoryName: item.question.category.name,
      questionText: item.question.questionText,
      questionType: item.question.questionType,
      correctChoiceCount: item.question.correctChoiceCount,
      choices: item.question.choices.map((choice) => ({
        id: choice.id,
        text: choice.choiceText,
        sortOrder: choice.sortOrder,
      })),
    },
    answer: null,
  });
}
