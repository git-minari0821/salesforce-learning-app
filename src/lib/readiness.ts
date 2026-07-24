export type ReadinessInput = {
  accuracy: number;
  weightedCategoryAccuracy: number;
  coverage: number;
  latestMockScore: number | null;
  weakCategoryRatio: number;
  daysSinceStudy: number | null;
  answerCount: number;
};

export function calculateReadiness(input: ReadinessInput) {
  const recency =
    input.daysSinceStudy === null
      ? 0
      : Math.max(0, 100 - Math.min(input.daysSinceStudy, 30) * 3.33);
  const mock = input.latestMockScore ?? input.accuracy;
  const raw =
    input.accuracy * 0.2 +
    input.weightedCategoryAccuracy * 0.25 +
    input.coverage * 0.2 +
    mock * 0.25 +
    (100 - input.weakCategoryRatio * 100) * 0.05 +
    recency * 0.05;
  const score = Math.max(0, Math.min(100, Math.round(raw)));
  const label =
    score < 30
      ? "準備中"
      : score < 50
        ? "基礎固め"
        : score < 65
          ? "合格圏接近"
          : score < 80
            ? "合格圏"
            : "安定";
  return {
    score,
    label,
    confidence:
      input.answerCount < 20
        ? "LOW"
        : input.answerCount < 60
          ? "MEDIUM"
          : "HIGH",
    components: { ...input, recency, mock },
  } as const;
}
