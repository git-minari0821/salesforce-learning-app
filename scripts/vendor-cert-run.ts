/**
 * ベンダー資格の問題生成＋AIレビューを実行する（Claude API を呼ぶ・課金あり）。
 *
 * 実行前に費用見積もりを表示し、オーナーが承認した金額（--approve-usd）が
 * 見積もり以上かつ設定の上限以下のときだけ実行する。
 *
 * 見積もりだけ: npx tsx scripts/vendor-cert-run.ts <slug>
 * 初回生成:     npx tsx scripts/vendor-cert-run.ts <slug> --approve-usd=4.8
 * 補充:         npx tsx scripts/vendor-cert-run.ts <slug> supplement 6 --approve-usd=0.6
 */
import "dotenv/config";
import { db } from "../src/lib/db";
import { getStageModel } from "../src/lib/ai/claude";
import {
  getCertificationPipelineConfig,
  pipelineUsage,
  runPipeline,
  supplementPipeline,
} from "../src/services/certification-pipeline-service";
import {
  assertApprovedBudget,
  estimatePipelineCost,
} from "../src/services/pipeline-cost-estimate";

async function main() {
  const args = process.argv.slice(2);
  const approveArg = args.find((arg) => arg.startsWith("--approve-usd="));
  const [slug, mode, countText] = args.filter((arg) => !arg.startsWith("--"));
  const config = getCertificationPipelineConfig(slug ?? "");
  const supplement = mode === "supplement";
  if (mode !== undefined && !supplement) throw new Error("INVALID_MODE");
  const count = supplement ? Number(countText) : config.target;
  if (!Number.isInteger(count) || count < 1 || count > 120)
    throw new Error("INVALID_ARGUMENT");

  const usage = await pipelineUsage(config);
  const estimate = estimatePipelineCost(count, getStageModel("generation"));
  const capUsd =
    (config.totalBudgetMicrosUsd - usage.costMicrosUsd) / 1_000_000;
  console.log(
    JSON.stringify(
      {
        slug: config.certification.slug,
        mode: supplement ? "supplement" : "initial",
        questionCount: count,
        estimate,
        spentUsd: usage.costMicrosUsd / 1_000_000,
        remainingCapUsd: capUsd,
      },
      null,
      2,
    ),
  );
  if (!approveArg) {
    console.log(
      "見積もりのみ表示しました。実行するには --approve-usd=<承認額> を付けてください。",
    );
    return;
  }
  assertApprovedBudget({
    approvedUsd: Number(approveArg.split("=")[1]),
    estimateUsd: estimate.totalUsd,
    capUsd,
  });

  const admin = await db.user.findFirstOrThrow({
    where: { role: "ADMIN", isActive: true },
    orderBy: { lastLoginAt: "desc" },
    select: { id: true },
  });
  if (supplement) await supplementPipeline(config, admin.id, count);
  else await runPipeline(config, admin.id);
  console.log(JSON.stringify(await pipelineUsage(config)));
}

main()
  .catch((error) => {
    console.error(
      error instanceof Error ? error.message : "VENDOR_CERT_RUN_FAILED",
    );
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
