import { db } from "@/lib/db";
import { incorrectQuestionWhere } from "@/lib/review-scope";

/** 復習ページの「間違えた問題」の件数（学習履歴の説明にも使う） */
export function countIncorrectQuestions(userId: string) {
  return db.question.count({ where: incorrectQuestionWhere(userId) });
}

export async function listIncorrectQuestions(userId: string) {
  const questions = await db.question.findMany({
    where: incorrectQuestionWhere(userId),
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
