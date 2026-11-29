import { NextResponse } from "next/server";
import { getActiveActor } from "@/lib/permissions";
import { checkAnswerRateLimit } from "@/lib/rate-limit";
import { submitAnswerSchema } from "@/schemas/practice";
import {
  PracticeServiceError,
  submitAnswer,
} from "@/services/practice-service";

const statuses: Record<string, number> = {
  SESSION_NOT_FOUND: 404,
  FORBIDDEN: 403,
  SESSION_NOT_ACTIVE: 409,
  QUESTION_NOT_FOUND: 404,
  INVALID_POSITION: 409,
  INVALID_SELECTION_COUNT: 400,
  INVALID_CHOICE: 400,
  ALREADY_ANSWERED: 409,
};

export async function POST(
  request: Request,
  { params }: { params: Promise<{ sessionId: string }> },
) {
  const actor = await getActiveActor();
  if (!actor)
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "ログインが必要です。" } },
      { status: 401 },
    );
  const rate = await checkAnswerRateLimit(actor.id);
  if (!rate.allowed)
    return NextResponse.json(
      {
        error: {
          code: "RATE_LIMITED",
          message:
            "回答が短時間に集中しています。少し待ってから再試行してください。",
        },
      },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      },
    );
  const parsed = submitAnswerSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success)
    return NextResponse.json(
      {
        error: { code: "BAD_REQUEST", message: "回答内容を確認してください。" },
      },
      { status: 400 },
    );
  try {
    const { sessionId } = await params;
    return NextResponse.json(
      await submitAnswer(actor.id, sessionId, parsed.data),
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof PracticeServiceError)
      return NextResponse.json(
        {
          error: {
            code: error.code,
            message:
              error.code === "ALREADY_ANSWERED"
                ? "この問題には回答済みです。"
                : "回答を保存できませんでした。",
          },
        },
        { status: statuses[error.code] ?? 400 },
      );
    throw error;
  }
}
