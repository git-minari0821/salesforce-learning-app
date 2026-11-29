import {
  CLAUDE_PRICING,
  FINAL_REVIEW_MODEL,
  FIRST_REVIEW_MODEL,
} from "@/lib/ai/claude";

/**
 * 実行前の費用見積もり（Claude API の単価）。
 *
 * 1問あたりのトークン量は Phase D（AWS CLF-C02、71問生成）の実測値を基準にし、
 * Claude 向けに次を上乗せする:
 * - TOKENIZER_FACTOR: 日本語のトークン数の差（保守的に 1.2 倍）
 * - 出力の思考トークン: effort high の段は可視出力の 2 倍、medium は 1.5 倍を追加
 * - REJECT_BUFFER: レビューで落ちる分の再生成（15%）
 */
const MEASURED_PER_QUESTION = {
  generation: { input: 532, output: 540 },
  firstReview: { input: 516, output: 146 },
  finalReview: { input: 845, output: 238 },
} as const;

const TOKENIZER_FACTOR = 1.2;
const THINKING_MULTIPLIER = { generation: 3, firstReview: 2.5, finalReview: 3 };
const REJECT_BUFFER = 1.15;

export type StageEstimate = {
  stage: keyof typeof MEASURED_PER_QUESTION;
  model: string;
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
};

export function estimatePipelineCost(
  questionCount: number,
  generationModel: string,
) {
  const generated = Math.ceil(questionCount * REJECT_BUFFER);
  const models = {
    generation: generationModel,
    firstReview: FIRST_REVIEW_MODEL,
    finalReview: FINAL_REVIEW_MODEL,
  };
  const stages: StageEstimate[] = (
    Object.keys(MEASURED_PER_QUESTION) as (keyof typeof MEASURED_PER_QUESTION)[]
  ).map((stage) => {
    const model = models[stage];
    const price = CLAUDE_PRICING[model];
    if (!price) throw new Error(`PRICE_UNKNOWN:${model}`);
    const per = MEASURED_PER_QUESTION[stage];
    const inputTokens = Math.round(generated * per.input * TOKENIZER_FACTOR);
    const outputTokens = Math.round(
      generated * per.output * TOKENIZER_FACTOR * THINKING_MULTIPLIER[stage],
    );
    return {
      stage,
      model,
      inputTokens,
      outputTokens,
      costUsd:
        (inputTokens * price.input + outputTokens * price.output) / 1_000_000,
    };
  });
  return {
    questionCount,
    generatedQuestionCount: generated,
    stages,
    totalUsd: stages.reduce((total, stage) => total + stage.costUsd, 0),
  };
}

/**
 * ハイブリッド方式の最終レビュー（Claude Opus 5.5）の実測値（Claude のトークン、思考込み）。
 * 2026-11-29 AZ-900 batch-01: 10問で入力 11,902 / 出力 3,315 トークン、実費 0.115 USD。
 * 問題の長さのばらつきに備えて 1.3 倍の余裕を見る。
 */
const CLAUDE_FINAL_REVIEW_PER_QUESTION = { input: 1190, output: 332 };
const FINAL_REVIEW_SAFETY = 1.3;

/** ハイブリッド方式（執筆はセッション）で API を使う最終レビューだけの見積もり。 */
export function estimateFinalReviewCost(questionCount: number) {
  const price = CLAUDE_PRICING[FINAL_REVIEW_MODEL];
  const inputTokens = Math.round(
    questionCount *
      CLAUDE_FINAL_REVIEW_PER_QUESTION.input *
      FINAL_REVIEW_SAFETY,
  );
  const outputTokens = Math.round(
    questionCount *
      CLAUDE_FINAL_REVIEW_PER_QUESTION.output *
      FINAL_REVIEW_SAFETY,
  );
  return {
    questionCount,
    model: FINAL_REVIEW_MODEL,
    inputTokens,
    outputTokens,
    totalUsd:
      (inputTokens * price.input + outputTokens * price.output) / 1_000_000,
  };
}

/**
 * 承認額の検証。承認額が見積もり以上かつ設定の上限以下のときだけ実行を許可する。
 */
export function assertApprovedBudget(input: {
  approvedUsd: number | undefined;
  estimateUsd: number;
  capUsd: number;
}) {
  if (input.approvedUsd === undefined || !Number.isFinite(input.approvedUsd))
    throw new Error("APPROVAL_REQUIRED");
  if (input.approvedUsd < input.estimateUsd)
    throw new Error("APPROVED_BELOW_ESTIMATE");
  if (input.approvedUsd > input.capUsd) throw new Error("APPROVED_ABOVE_CAP");
}
