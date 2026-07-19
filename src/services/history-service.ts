import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { jstStartOfDay } from "@/lib/jst-date";
import type { HistoryFilters } from "@/schemas/history";

const PAGE_SIZE = 50;

export async function listLearningHistory(
  userId: string,
  filters: HistoryFilters,
  now = new Date(),
) {
  const question: Prisma.QuestionWhereInput = {
    certificationId: filters.certificationId || undefined,
    categoryId: filters.categoryId || undefined,
  };
  const where: Prisma.AnswerWhereInput = {
    userId,
    isCorrect:
      filters.result === "all" ? undefined : filters.result === "correct",
    answeredAt:
      filters.period === "all"
        ? undefined
        : { gte: jstStartOfDay(now, Number(filters.period) - 1) },
    question,
  };
  const totalItems = await db.answer.count({ where });
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  const page = Math.min(filters.page, totalPages);
  const items = await db.answer.findMany({
    where,
    orderBy: [{ answeredAt: "desc" }, { id: "desc" }],
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    select: {
      id: true,
      isCorrect: true,
      answeredAt: true,
      responseTimeMs: true,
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
  return { items, page, pageSize: PAGE_SIZE, totalItems, totalPages };
}

export async function getHistoryFilterOptions() {
  return db.certification.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      categories: {
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        select: { id: true, name: true },
      },
    },
  });
}
