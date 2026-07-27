import { db } from "@/lib/db";

export class FavoriteServiceError extends Error {
  constructor(public readonly code: "QUESTION_NOT_FOUND") {
    super(code);
    this.name = "FavoriteServiceError";
  }
}

async function requirePublishedQuestion(questionId: string) {
  const question = await db.question.findFirst({
    where: { id: questionId, status: "PUBLISHED", deletedAt: null },
    select: { id: true },
  });
  if (!question) throw new FavoriteServiceError("QUESTION_NOT_FOUND");
  return question;
}

export async function addFavorite(userId: string, questionId: string) {
  await requirePublishedQuestion(questionId);
  await db.favoriteQuestion.upsert({
    where: { userId_questionId: { userId, questionId } },
    update: {},
    create: { userId, questionId },
  });
  return { isFavorite: true };
}

export async function removeFavorite(userId: string, questionId: string) {
  await db.favoriteQuestion.deleteMany({ where: { userId, questionId } });
  return { isFavorite: false };
}

export async function listFavorites(userId: string) {
  return db.favoriteQuestion.findMany({
    where: {
      userId,
      question: {
        status: "PUBLISHED",
        deletedAt: null,
        certification: { isPublished: true, isVisible: true },
      },
    },
    orderBy: { createdAt: "desc" },
    select: {
      createdAt: true,
      question: {
        select: {
          id: true,
          questionText: true,
          certification: { select: { id: true, name: true } },
          category: { select: { id: true, name: true } },
        },
      },
    },
  });
}
