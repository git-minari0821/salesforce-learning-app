export type MasteryState =
  "UNLEARNED" | "REVIEW_REQUIRED" | "LEARNING" | "MASTERED";

export function determineMastery(results: boolean[]): MasteryState {
  if (!results.length) return "UNLEARNED";
  if (!results.at(-1)) return "REVIEW_REQUIRED";
  if (results.length >= 2 && results.at(-1) && results.at(-2))
    return "MASTERED";
  return results.some((result) => !result) ? "LEARNING" : "LEARNING";
}

export function heatmapLevel(accuracy: number | null, answers: number) {
  if (accuracy === null || answers < 5)
    return { level: "NEUTRAL", label: "データ不足" } as const;
  if (accuracy < 50)
    return { level: "CRITICAL", label: "最優先で復習" } as const;
  if (accuracy < 70) return { level: "REVIEW", label: "要復習" } as const;
  if (accuracy < 85)
    return { level: "CANDIDATE", label: "合格圏候補" } as const;
  return { level: "GOOD", label: "良好" } as const;
}

export function streaks(dateKeys: string[]) {
  const days = [...new Set(dateKeys)].sort();
  let longest = 0;
  let run = 0;
  let previous = 0;
  for (const day of days) {
    const current = Date.parse(`${day}T00:00:00Z`) / 86_400_000;
    run = current - previous === 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = current;
  }
  return { longest, finalRun: run };
}

export function goalProgress(answerCount: number, target: number) {
  return {
    percent:
      target > 0 ? Math.min(100, Math.round((answerCount / target) * 100)) : 0,
    achieved: target > 0 && answerCount >= target,
  };
}

export function examReadyScore(input: {
  accuracy: number;
  mastered: number;
  learned: number;
  total: number;
}) {
  if (input.total <= 0) return 0;
  const masteryRate = (input.mastered / input.total) * 100;
  const coverage = (input.learned / input.total) * 100;
  return Math.max(
    0,
    Math.min(
      100,
      Math.round(input.accuracy * 0.5 + masteryRate * 0.3 + coverage * 0.2),
    ),
  );
}

export function nextMasteryRound(
  attempts: { questionId: string; isCorrect: boolean }[],
) {
  return [
    ...new Set(
      attempts
        .filter(({ isCorrect }) => !isCorrect)
        .map(({ questionId }) => questionId),
    ),
  ];
}
