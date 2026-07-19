import {
  calculateCurrentStreak,
  getJstDateKey,
  jstStartOfDay,
} from "@/lib/jst-date";

export type CategoryAnswer = {
  isCorrect: boolean;
  answeredAt: Date;
  question: {
    category: {
      id: string;
      name: string;
      certification: { id: string; name: string };
    };
  };
};

export function summarizeAnswers(answers: CategoryAnswer[], now = new Date()) {
  const totalAnswers = answers.length;
  const correctAnswers = answers.filter(({ isCorrect }) => isCorrect).length;
  const studyDays = new Set(
    answers.map(({ answeredAt }) => getJstDateKey(answeredAt)),
  ).size;
  const answersLast7Days = answers.filter(
    ({ answeredAt }) => answeredAt >= jstStartOfDay(now, 6),
  ).length;
  return {
    totalAnswers,
    correctAnswers,
    accuracyRate: totalAnswers
      ? Math.round((correctAnswers / totalAnswers) * 100)
      : 0,
    studyDays,
    currentStreak: calculateCurrentStreak(
      answers.map(({ answeredAt }) => answeredAt),
      now,
    ),
    answersLast7Days,
  };
}

export function aggregateCategories(answers: CategoryAnswer[]) {
  const groups = new Map<
    string,
    {
      categoryId: string;
      name: string;
      certificationId: string;
      certificationName: string;
      answerCount: number;
      correctCount: number;
    }
  >();
  for (const answer of answers) {
    const category = answer.question.category;
    const group = groups.get(category.id) ?? {
      categoryId: category.id,
      name: category.name,
      certificationId: category.certification.id,
      certificationName: category.certification.name,
      answerCount: 0,
      correctCount: 0,
    };
    group.answerCount += 1;
    if (answer.isCorrect) group.correctCount += 1;
    groups.set(category.id, group);
  }
  return [...groups.values()]
    .map((group) => ({
      ...group,
      accuracyRate: group.answerCount
        ? Math.round((group.correctCount / group.answerCount) * 100)
        : 0,
    }))
    .sort(
      (a, b) =>
        a.certificationName.localeCompare(b.certificationName, "ja") ||
        a.name.localeCompare(b.name, "ja"),
    );
}

export function findWeakCategories(recentAnswers: CategoryAnswer[]) {
  return aggregateCategories(recentAnswers)
    .filter(
      ({ answerCount, accuracyRate }) => answerCount >= 5 && accuracyRate < 70,
    )
    .sort(
      (a, b) =>
        a.accuracyRate - b.accuracyRate || b.answerCount - a.answerCount,
    )
    .slice(0, 3);
}
