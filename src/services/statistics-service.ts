import { db } from "@/lib/db";
import { jstStartOfDay } from "@/lib/jst-date";
import {
  aggregateCategories,
  findWeakCategories,
  summarizeAnswers,
} from "@/lib/statistics";

export async function getDashboardStats(userId: string, now = new Date()) {
  const answers = await db.answer.findMany({
    where: { userId },
    orderBy: { answeredAt: "desc" },
    select: {
      isCorrect: true,
      answeredAt: true,
      question: {
        select: {
          category: {
            select: {
              id: true,
              name: true,
              certification: { select: { id: true, name: true } },
            },
          },
        },
      },
    },
  });
  const recentAnswers = answers
    .filter(({ answeredAt }) => answeredAt >= jstStartOfDay(now, 89))
    .slice(0, 50);
  return {
    ...summarizeAnswers(answers, now),
    categoryStats: aggregateCategories(answers),
    weakCategories: findWeakCategories(recentAnswers),
  };
}
