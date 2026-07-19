import { NextResponse } from "next/server";
import { getActiveActor } from "@/lib/permissions";
import {
  addFavorite,
  FavoriteServiceError,
  removeFavorite,
} from "@/services/favorite-service";

async function userAndQuestion(params: Promise<{ questionId: string }>) {
  const actor = await getActiveActor();
  if (!actor) return null;
  return { userId: actor.id, questionId: (await params).questionId };
}

export async function PUT(
  _request: Request,
  { params }: { params: Promise<{ questionId: string }> },
) {
  const input = await userAndQuestion(params);
  if (!input)
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED" } },
      { status: 401 },
    );
  try {
    return NextResponse.json(await addFavorite(input.userId, input.questionId));
  } catch (error) {
    if (error instanceof FavoriteServiceError)
      return NextResponse.json(
        { error: { code: error.code } },
        { status: 404 },
      );
    throw error;
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ questionId: string }> },
) {
  const input = await userAndQuestion(params);
  if (!input)
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED" } },
      { status: 401 },
    );
  return NextResponse.json(
    await removeFavorite(input.userId, input.questionId),
  );
}
