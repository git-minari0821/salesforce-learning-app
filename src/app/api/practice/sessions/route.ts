import { NextResponse } from "next/server";
import { getActiveActor } from "@/lib/permissions";
import { checkSessionCreateRateLimit } from "@/lib/rate-limit";
import { createPracticeSessionSchema } from "@/schemas/practice";
import {
  createSession,
  PracticeServiceError,
} from "@/services/practice-service";

export async function POST(request: Request) {
  const actor = await getActiveActor();
  if (!actor)
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "ログインが必要です。" } },
      { status: 401 },
    );
  const rate = await checkSessionCreateRateLimit(actor.id);
  if (!rate.allowed)
    return NextResponse.json(
      {
        error: {
          code: "RATE_LIMITED",
          message:
            "短時間に多くの演習を開始しています。少し待ってから再試行してください。",
        },
      },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      },
    );
  const parsed = createPracticeSessionSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success)
    return NextResponse.json(
      {
        error: { code: "BAD_REQUEST", message: "演習条件を確認してください。" },
      },
      { status: 400 },
    );
  try {
    return NextResponse.json(await createSession(actor.id, parsed.data), {
      status: 201,
    });
  } catch (error) {
    if (error instanceof PracticeServiceError) {
      const noQuestions = error.code === "NO_QUESTIONS_AVAILABLE";
      return NextResponse.json(
        {
          error: {
            code: error.code,
            message: noQuestions
              ? error.details
                ? `指定した${error.details.requested}問に対して、利用可能な公開問題は${error.details.available}問です。問題数または条件を変更してください。`
                : "条件に該当する問題がありません。"
              : "指定された資格またはカテゴリを確認してください。",
          },
        },
        { status: noQuestions ? 422 : 400 },
      );
    }
    throw error;
  }
}
