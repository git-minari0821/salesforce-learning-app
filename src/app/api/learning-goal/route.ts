import { NextResponse } from "next/server";
import { getActiveActor } from "@/lib/permissions";
import { db } from "@/lib/db";
import { learningGoalSchema } from "@/schemas/learning-goal";

export async function PUT(request: Request) {
  const actor = await getActiveActor();
  if (!actor)
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const parsed = learningGoalSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success)
    return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  return NextResponse.json(
    await db.userLearningGoal.upsert({
      where: { userId: actor.id },
      create: { userId: actor.id, ...parsed.data },
      update: parsed.data,
      select: {
        enabled: true,
        dailyQuestionTarget: true,
        dailyMinutesTarget: true,
      },
    }),
  );
}
