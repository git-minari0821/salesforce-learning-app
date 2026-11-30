/** 学習進捗 = 回答済みの問題数（重複なし）÷ 公開問題数。0〜100 の整数。 */
export function certificationProgressPercent(item: {
  publishedQuestionCount: number;
  answeredQuestionCount: number;
}) {
  if (!item.publishedQuestionCount) return 0;
  return Math.min(
    100,
    Math.round(
      (item.answeredQuestionCount / item.publishedQuestionCount) * 100,
    ),
  );
}
