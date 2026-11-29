/**
 * ベンダー資格の問題生成＋AIレビューを実行する（OpenAI API を呼ぶ・課金あり）。
 * オーナーの費用承認後にだけ実行する。上限は設定の totalBudgetMicrosUsd。
 *
 * 実行: npx tsx scripts/vendor-cert-run.ts <slug>                初回生成＋レビュー
 *       npx tsx scripts/vendor-cert-run.ts <slug> supplement 6   不足分の補充＋レビュー
 */
import "dotenv/config";
import { db } from "../src/lib/db";
import {
  getCertificationPipelineConfig,
  pipelineUsage,
  runPipeline,
  supplementPipeline,
} from "../src/services/certification-pipeline-service";

async function main() {
  const [slug, mode, countText] = process.argv.slice(2);
  const config = getCertificationPipelineConfig(slug ?? "");
  const admin = await db.user.findFirstOrThrow({
    where: { role: "ADMIN", isActive: true },
    orderBy: { lastLoginAt: "desc" },
    select: { id: true },
  });
  if (mode === "supplement") {
    const count = Number(countText);
    if (!Number.isInteger(count) || count < 1 || count > 40)
      throw new Error("INVALID_ARGUMENT");
    await supplementPipeline(config, admin.id, count);
  } else if (mode === undefined) {
    await runPipeline(config, admin.id);
  } else {
    throw new Error("INVALID_MODE");
  }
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
