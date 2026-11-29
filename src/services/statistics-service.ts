import { db } from "@/lib/db";
import { jstStartOfDay } from "@/lib/jst-date";
import {
  aggregateCategories,
  findWeakCategories,
  summarizeAnswers,
} from "@/lib/statistics";
import { calculateReadiness } from "@/lib/readiness";
import {
  determineMastery,
  examReadyScore,
  heatmapLevel,
  streaks,
} from "@/lib/mastery";

const dayKey = (date: Date) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);

export async function getDashboardStats(userId: string, now = new Date()) {
  const [
    answers,
    certifications,
    mockSessions,
    favoriteCount,
    goal,
    practiceSessions,
    mockAnswers,
  ] = await Promise.all([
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
      where: {
        isPublished: true,
        isVisible: true,
        vendor: { isVisible: true },
      },
      orderBy: [{ vendor: { sortOrder: "asc" } }, { sortOrder: "asc" }],
      include: {
        vendor: { select: { name: true } },
        categories: {
          where: { isPublished: true },
          select: {
            id: true,
            name: true,
            examWeightPercent: true,
            _count: {
              select: {
                questions: {
                  where: { status: "PUBLISHED", deletedAt: null },
                },
              },
            },
          },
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
    db.userLearningGoal.findUnique({ where: { userId } }),
    db.practiceSession.findMany({
      where: { userId, startedAt: { gte: jstStartOfDay(now, 365) } },
      select: {
        startedAt: true,
        completedAt: true,
        mode: true,
        certificationId: true,
      },
    }),
    db.mockExamAnswer.findMany({
      where: {
        sessionQuestion: {
          mockExamSession: {
            userId,
            status: { in: ["SUBMITTED", "AUTO_SUBMITTED"] },
          },
        },
      },
      select: {
        isCorrect: true,
        updatedAt: true,
        sessionQuestion: {
          select: {
            questionId: true,
            question: { select: { categoryId: true, certificationId: true } },
          },
        },
      },
    }),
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
      const histories = new Map<string, { at: Date; correct: boolean }[]>();
      for (const row of certAnswers.filter(
        (answer) => answer.question.category.id === category.id,
      )) {
        const list = histories.get(row.questionId) ?? [];
        list.push({ at: row.answeredAt, correct: row.isCorrect });
        histories.set(row.questionId, list);
      }
      for (const row of mockAnswers.filter(
        (answer) => answer.sessionQuestion.question.categoryId === category.id,
      )) {
        const list = histories.get(row.sessionQuestion.questionId) ?? [];
        list.push({ at: row.updatedAt, correct: Boolean(row.isCorrect) });
        histories.set(row.sessionQuestion.questionId, list);
      }
      const states = [...histories.values()].map((history) =>
        determineMastery(
          history
            .sort((a, b) => a.at.getTime() - b.at.getTime())
            .map(({ correct }) => correct),
        ),
      );
      const accuracyValue = rows.length
        ? (rows.filter(({ isCorrect }) => isCorrect).length / rows.length) * 100
        : null;
      return {
        ...category,
        answers: rows.length,
        accuracy: accuracyValue ?? 0,
        mastered: states.filter((state) => state === "MASTERED").length,
        learning: states.filter((state) => state === "LEARNING").length,
        reviewRequired: states.filter((state) => state === "REVIEW_REQUIRED")
          .length,
        unlearned: Math.max(0, category._count.questions - states.length),
        heatmap: heatmapLevel(accuracyValue, rows.length),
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
    const masteredCount = categoryAccuracy.reduce(
      (sum, row) => sum + row.mastered,
      0,
    );
    const learningCount = categoryAccuracy.reduce(
      (sum, row) => sum + row.learning,
      0,
    );
    const reviewRequiredCount = categoryAccuracy.reduce(
      (sum, row) => sum + row.reviewRequired,
      0,
    );
    const learnedCount = masteredCount + learningCount + reviewRequiredCount;
    const unlearnedCount = Math.max(
      0,
      certification._count.questions - learnedCount,
    );
    const readyScore = examReadyScore({
      accuracy,
      mastered: masteredCount,
      learned: learnedCount,
      total: certification._count.questions,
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
      vendorName: certification.vendor.name,
      answerCount: certAnswers.length,
      readiness,
      recommendation,
      categoryAccuracy,
      examReadyScore: readyScore,
      masteryCounts: {
        mastered: masteredCount,
        learning: learningCount,
        reviewRequired: reviewRequiredCount,
        unlearned: unlearnedCount,
      },
    };
  });
  const todayKey = dayKey(now);
  const calendarMap = new Map<
    string,
    {
      date: string;
      answers: number;
      correct: number;
      sessions: number;
      reviewSessions: number;
      mockExams: number;
      minutes: number;
      certifications: Set<string>;
    }
  >();
  for (let offset = 364; offset >= 0; offset -= 1) {
    const date = new Date(now.getTime() - offset * 86_400_000);
    const key = dayKey(date);
    calendarMap.set(key, {
      date: key,
      answers: 0,
      correct: 0,
      sessions: 0,
      reviewSessions: 0,
      mockExams: 0,
      minutes: 0,
      certifications: new Set(),
    });
  }
  for (const answer of answers) {
    const row = calendarMap.get(dayKey(answer.answeredAt));
    if (row) {
      row.answers += 1;
      if (answer.isCorrect) row.correct += 1;
      row.certifications.add(answer.question.category.certification.id);
    }
  }
  for (const session of practiceSessions) {
    const row = calendarMap.get(dayKey(session.startedAt));
    if (row) {
      row.sessions += 1;
      if (session.mode === "MASTER_UNTIL_CORRECT") row.reviewSessions += 1;
      row.certifications.add(session.certificationId);
      if (session.completedAt)
        row.minutes += Math.max(
          1,
          Math.round(
            (session.completedAt.getTime() - session.startedAt.getTime()) /
              60_000,
          ),
        );
    }
  }
  for (const session of mockSessions) {
    if (!session.submittedAt) continue;
    const row = calendarMap.get(dayKey(session.submittedAt));
    if (row) {
      row.mockExams += 1;
      row.certifications.add(session.certificationId);
    }
  }
  const calendar = [...calendarMap.values()].map((row) => ({
    ...row,
    certifications: row.certifications.size,
  }));
  const studyDates = calendar
    .filter(({ answers }) => answers > 0)
    .map(({ date }) => date);
  const streak = streaks(studyDates);
  const today = calendar.find(({ date }) => date === todayKey) ?? {
    answers: 0,
    correct: 0,
    minutes: 0,
  };
  return {
    ...summarizeAnswers(answers, now),
    categoryStats: aggregateCategories(answers),
    weakCategories: findWeakCategories(recentAnswers),
    certificationInsights,
    favoriteCount,
    goal: goal ?? {
      enabled: true,
      dailyQuestionTarget: 10,
      dailyMinutesTarget: null,
    },
    today,
    calendar,
    longestStreak: streak.longest,
    lastStudiedCertificationId:
      answers[0]?.question.category.certification.id ??
      certifications[0]?.id ??
      "",
  };
}
