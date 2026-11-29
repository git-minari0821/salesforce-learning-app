/**
 * ハイブリッド方式: 取り込んだ問題を API（Claude Opus 5.5）で独立に最終レビューする（課金あり）。
 * 実行前に見積もりを表示し、--approve-usd が見積もり以上かつ上限以下のときだけ実行する。
 * レビュー後、最終レビューのスコアを品質スコアに反映する（公開スクリプトの条件: 87点以上）。
 *
 * 見積もりだけ: npx tsx scripts/authored-review.ts <certification-slug>
 * 実行:         npx tsx scripts/authored-review.ts <certification-slug> --approve-usd=1.5
 */
import "dotenv/config";
import { db } from "../src/lib/db";
import {
  AUTHORED_PREFIX,
  applyFinalReviewScores,
} from "../src/services/authored-import-service";
import { CERTIFICATION_PIPELINE_CONFIGS } from "../src/services/certification-pipeline-configs";
import {
  FINAL_REVIEW_CALL_RESERVE_MICROS,
  ensurePhase25Batches,
  runPhase25FinalReviews,
} from "../src/services/phase25-final-review-service";
import {
  assertApprovedBudget,
  estimateFinalReviewCost,
} from "../src/services/pipeline-cost-estimate";

/** 1回の実行で使える上限（USD）。資格あたりの最終レビュー費用の想定に余裕を持たせた値。 */
const RUN_CAP_USD = 3;

async function main() {
  const args = process.argv.slice(2);
  const slug = args.find((arg) => !arg.startsWith("--"));
  if (!slug) throw new Error("SLUG_REQUIRED");
  const approveArg = args.find((arg) => arg.startsWith("--approve-usd="));
  // 公開スクリプトと揃えるため、ベンダー資格は設定の reviewVersion を使う。
  const config = CERTIFICATION_PIPELINE_CONFIGS.find(
    (item) => item.certification.slug === slug,
  );
  const reviewPromptVersion = `${config?.reviewVersion ?? "authored-final-review-v1"}:${slug}`;
  const sourcePromptPrefix = `${AUTHORED_PREFIX}:${slug}:`;

  const pending = await db.question.count({
    where: {
      certification: { slug },
      status: "DRAFT",
      deletedAt: null,
      generationPromptVersion: { startsWith: sourcePromptPrefix },
      OR: [{ finalReview: null }, { finalReview: { decision: null } }],
    },
  });
  const estimate = estimateFinalReviewCost(pending);
  // 呼び出し前の上限チェックは1回分の最大見込み額（予約額）で行うため、
  // 承認額は「見積もり」と「1回分の予約額」の大きい方以上が必要。実費は見積もり程度。
  const requiredApprovalUsd = Math.max(
    estimate.totalUsd,
    FINAL_REVIEW_CALL_RESERVE_MICROS / 1_000_000,
  );
  console.log(
    JSON.stringify(
      { slug, reviewPromptVersion, pending, estimate, requiredApprovalUsd },
      null,
      2,
    ),
  );
  if (!pending) return;
  if (!approveArg) {
    console.log(
      "見積もりのみ表示しました。実行するには --approve-usd=<承認額> を付けてください。",
    );
    return;
  }
  const approvedUsd = Number(approveArg.split("=")[1]);
  assertApprovedBudget({
    approvedUsd,
    estimateUsd: requiredApprovalUsd,
    capUsd: RUN_CAP_USD,
  });

  const admin = await db.user.findFirstOrThrow({
    where: { role: "ADMIN", isActive: true },
    orderBy: { lastLoginAt: "desc" },
    select: { id: true },
  });
  // phase25 の上限チェックはこのレビュー版の累計で判定するため、
  // これまでの使用分に今回の承認額・呼び出し回数を上乗せして渡す。
  const before = await db.finalReviewBatch.aggregate({
    where: { promptVersion: reviewPromptVersion },
    _sum: { apiCallCount: true, estimatedCostMicrosUsd: true },
  });
  const budgetMicrosUsd =
    (before._sum.estimatedCostMicrosUsd ?? 0) +
    Math.round(approvedUsd * 1_000_000);
  const maxApiCalls =
    (before._sum.apiCallCount ?? 0) + Math.ceil(pending / 10) + 4;
  await ensurePhase25Batches(admin.id, {
    sourcePromptPrefix,
    reviewPromptVersion,
    maxApiCalls,
    budgetMicrosUsd,
    requireFirstReviewScore: false,
  });
  await runPhase25FinalReviews({
    sourcePromptPrefix,
    reviewPromptVersion,
    apiLimit: maxApiCalls,
    budgetMicrosUsd,
  });
  const scored = await applyFinalReviewScores(slug, reviewPromptVersion);
  const decisions = await db.finalReviewItem.groupBy({
    by: ["decision"],
    where: {
      batch: { promptVersion: reviewPromptVersion },
      question: { generationPromptVersion: { startsWith: sourcePromptPrefix } },
    },
    _count: { _all: true },
  });
  const usage = await db.finalReviewBatch.aggregate({
    where: { promptVersion: reviewPromptVersion },
    _sum: { apiCallCount: true, estimatedCostMicrosUsd: true },
  });
  console.log(
    JSON.stringify(
      {
        scored,
        decisions: decisions.map(({ decision, _count }) => ({
          decision,
          count: _count._all,
        })),
        calls: usage._sum.apiCallCount ?? 0,
        costUsd: (usage._sum.estimatedCostMicrosUsd ?? 0) / 1_000_000,
      },
      null,
      2,
    ),
  );
}

main()
  .catch((error) => {
    console.error(
      error instanceof Error ? error.message : "AUTHORED_REVIEW_FAILED",
    );
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
