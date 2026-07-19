import { NextResponse } from "next/server";
import { getActiveActor } from "@/lib/permissions";
import { createReviewSessionSchema } from "@/schemas/practice";
import {
  createReviewSession,
  PracticeServiceError,
} from "@/services/practice-service";

export async function POST(request: Request) {
  const actor = await getActiveActor();
  if (!actor)
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED" } },
      { status: 401 },
    );
  const parsed = createReviewSessionSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success)
    return NextResponse.json(
      {
        error: {
          code: "BAD_REQUEST",
          message: "問題を1件以上選択してください。",
        },
      },
      { status: 400 },
    );
  try {
    return NextResponse.json(await createReviewSession(actor.id, parsed.data), {
      status: 201,
    });
  } catch (error) {
    if (error instanceof PracticeServiceError)
      return NextResponse.json(
        {
          error: {
            code: error.code,
            message: "選択した問題は現在演習できません。",
          },
        },
        { status: error.code === "NO_QUESTIONS_AVAILABLE" ? 422 : 400 },
      );
    throw error;
  }
}
