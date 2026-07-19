import "dotenv/config";
import { db } from "../src/lib/db";
import { jstStartOfDay } from "../src/lib/jst-date";
import { historyFilterSchema } from "../src/schemas/history";
import { listLearningHistory } from "../src/services/history-service";
import { getDashboardStats } from "../src/services/statistics-service";

async function main() {
  const emails = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
  const user = await db.user.findFirst({
    where: { email: { in: emails, mode: "insensitive" } },
    select: { id: true },
  });
  const outsider = await db.user.findUnique({
    where: { email: "phase3-owner-check@example.invalid" },
    select: { id: true },
  });
  if (!user || !outsider) throw new Error("Verification users are missing");

  const stats = await getDashboardStats(user.id);
  const directTotal = await db.answer.count({ where: { userId: user.id } });
  const directCorrect = await db.answer.count({
    where: { userId: user.id, isCorrect: true },
  });
  const directLast7 = await db.answer.count({
    where: {
      userId: user.id,
      answeredAt: { gte: jstStartOfDay(new Date(), 6) },
    },
  });
  if (
    stats.totalAnswers !== directTotal ||
    stats.correctAnswers !== directCorrect ||
    stats.answersLast7Days !== directLast7
  )
    throw new Error("Dashboard aggregation does not match database counts");
  if (
    stats.categoryStats.some(
      ({ certificationId, certificationName }) =>
        !certificationId || !certificationName,
    )
  )
    throw new Error("Category statistics are not certification-aware");
  console.log(
    `DASHBOARD total=${stats.totalAnswers} correct=${stats.correctAnswers} accuracy=${stats.accuracyRate}`,
  );
  console.log(
    `JST days=${stats.studyDays} streak=${stats.currentStreak} last7=${stats.answersLast7Days}`,
  );

  const emptyStats = await getDashboardStats(outsider.id);
  const emptyHistory = await listLearningHistory(
    outsider.id,
    historyFilterSchema.parse({ period: "all" }),
  );
  if (
    emptyStats.totalAnswers !== 0 ||
    emptyStats.accuracyRate !== 0 ||
    emptyHistory.totalItems !== 0
  )
    throw new Error("Empty state or owner isolation failed");
  console.log("EMPTY_STATE total=0 accuracy=0 history=0");
  console.log("OWNER_ISOLATION=true");

  const all = await listLearningHistory(
    user.id,
    historyFilterSchema.parse({ period: "all", page: 1 }),
  );
  if (all.items.length > 50 || all.totalItems !== directTotal)
    throw new Error("History pagination failed");
  const sample = all.items[0];
  if (!sample) throw new Error("History sample is missing");
  const filtered = await listLearningHistory(
    user.id,
    historyFilterSchema.parse({
      period: "90",
      certificationId: sample.question.certification.id,
      categoryId: sample.question.category.id,
      result: sample.isCorrect ? "correct" : "incorrect",
      page: 1,
    }),
  );
  if (
    filtered.items.some(
      (item) =>
        item.question.certification.id !== sample.question.certification.id ||
        item.question.category.id !== sample.question.category.id ||
        item.isCorrect !== sample.isCorrect,
    )
  )
    throw new Error("History filters failed");
  console.log(
    `HISTORY total=${all.totalItems} pageSize=${all.pageSize} pages=${all.totalPages}`,
  );
  console.log("FILTERS period+certification+category+result=true");
}

main().finally(() => db.$disconnect());
