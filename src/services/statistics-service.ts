import { db } from "@/lib/db";
import { jstStartOfDay } from "@/lib/jst-date";
import {
  aggregateCategories,
  findWeakCategories,
  summarizeAnswers,
} from "@/lib/statistics";
import { calculateReadiness } from "@/lib/readiness";

export async function getDashboardStats(userId: string, now = new Date()) {
  const [answers, certifications, mockSessions, favoriteCount] =
    await Promise.all([
      db.answer.findMany({
        where: { userId },
        orderBy: { answeredAt: "desc" },
        select: {
          questionId: true,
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
      }),
      db.certification.findMany({
        where: { isPublished: true },
        orderBy: { sortOrder: "asc" },
        include: {
          categories: {
            where: { isPublished: true },
            select: { id: true, name: true, examWeightPercent: true },
          },
          _count: {
            select: {
              questions: { where: { status: "PUBLISHED", deletedAt: null } },
            },
          },
        },
      }),
      db.mockExamSession.findMany({
        where: { userId, status: { in: ["SUBMITTED", "AUTO_SUBMITTED"] } },
        orderBy: { submittedAt: "desc" },
        select: { certificationId: true, score: true, submittedAt: true },
      }),
      db.favoriteQuestion.count({ where: { userId } }),
    ]);
  const recentAnswers = answers
    .filter(({ answeredAt }) => answeredAt >= jstStartOfDay(now, 89))
    .slice(0, 50);
  const certificationInsights = certifications.map((certification) => {
    const certAnswers = answers.filter(
      (answer) =>
        answer.question.category.certification.id === certification.id,
    );
    const uniqueQuestions = new Set(
      certAnswers.map((answer) => answer.questionId),
    ).size;
    const accuracy = certAnswers.length
      ? (certAnswers.filter(({ isCorrect }) => isCorrect).length /
          certAnswers.length) *
        100
      : 0;
    const categoryAccuracy = certification.categories.map((category) => {
      const rows = certAnswers.filter(
        (answer) => answer.question.category.id === category.id,
      );
      return {
        ...category,
        answers: rows.length,
        accuracy: rows.length
          ? (rows.filter(({ isCorrect }) => isCorrect).length / rows.length) *
            100
          : 0,
      };
    });
    const weightTotal = categoryAccuracy.reduce(
      (sum, row) => sum + (row.examWeightPercent ?? 0),
      0,
    );
    const weightedCategoryAccuracy = weightTotal
      ? categoryAccuracy.reduce(
          (sum, row) => sum + row.accuracy * (row.examWeightPercent ?? 0),
          0,
        ) / weightTotal
      : accuracy;
    const weak = categoryAccuracy.filter(
      (row) => row.answers >= 5 && row.accuracy < 70,
    );
    const latest = certAnswers[0]?.answeredAt ?? null;
    const readiness = calculateReadiness({
      accuracy,
      weightedCategoryAccuracy,
      coverage: certification._count.questions
        ? Math.min(
            100,
            (uniqueQuestions / certification._count.questions) * 100,
          )
        : 0,
      latestMockScore:
        mockSessions.find((row) => row.certificationId === certification.id)
          ?.score ?? null,
      weakCategoryRatio: categoryAccuracy.length
        ? weak.length / categoryAccuracy.length
        : 0,
      daysSinceStudy: latest
        ? Math.floor((now.getTime() - latest.getTime()) / 86_400_000)
        : null,
      answerCount: certAnswers.length,
    });
    const recommendation = weak[0]
      ? {
          reason: `${weak[0].name}の正答率が70%未満です`,
          href: `/practice/setup?certificationId=${certification.id}&categoryId=${weak[0].id}&count=10`,
          action: "苦手カテゴリを10問演習",
        }
      : certAnswers.some(({ isCorrect }) => !isCorrect)
        ? {
            reason: "間違えた問題を復習できます",
            href: "/review",
            action: "誤答を復習",
          }
        : {
            reason: certAnswers.length
              ? "未回答問題で学習範囲を広げましょう"
              : "最初の10問から始めましょう",
            href: `/practice/setup?certificationId=${certification.id}&count=10`,
            action: "10問演習",
          };
    return {
      id: certification.id,
      name: certification.name,
      answerCount: certAnswers.length,
      readiness,
      recommendation,
    };
  });
  return {
    ...summarizeAnswers(answers, now),
    categoryStats: aggregateCategories(answers),
    weakCategories: findWeakCategories(recentAnswers),
    certificationInsights,
    favoriteCount,
  };
}
