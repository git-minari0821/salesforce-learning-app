import { db } from "@/lib/db";

export async function listIncorrectQuestions(userId: string) {
  const questions = await db.question.findMany({
    where: {
      status: "PUBLISHED",
      deletedAt: null,
      certification: { isPublished: true, isVisible: true },
      answers: { some: { userId, isCorrect: false } },
    },
    orderBy: [
      { certification: { sortOrder: "asc" } },
      { category: { sortOrder: "asc" } },
      { createdAt: "asc" },
    ],
    select: {
      id: true,
      questionText: true,
      certification: { select: { id: true, name: true } },
      category: { select: { id: true, name: true } },
      answers: {
        where: { userId },
        orderBy: { answeredAt: "desc" },
        take: 1,
        select: { isCorrect: true, answeredAt: true },
      },
      _count: { select: { answers: { where: { userId, isCorrect: false } } } },
    },
  });
  return questions.map((question) => ({
    ...question,
    latestAnswer: question.answers[0],
    incorrectCount: question._count.answers,
  }));
}
