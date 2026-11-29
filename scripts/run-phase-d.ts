/**
 * Phase D: CLF-C02 の問題生成＋AIレビューを実行する（OpenAI API を呼ぶ・課金あり）。
 * オーナーの費用承認後にだけ実行する。上限は PHASE_D_TOTAL_BUDGET_MICROS_USD。
 *
 * 実行: npx tsx scripts/run-phase-d.ts            （初回生成＋レビュー）
 *       npx tsx scripts/run-phase-d.ts supplement 8 （不足分の補充＋レビュー）
 */
import "dotenv/config";
import { db } from "../src/lib/db";
import {
  phaseDUsage,
  runPhaseD,
  supplementPhaseD,
} from "../src/services/phase-d-service";

async function main() {
  const [mode, countText] = process.argv.slice(2);
  const admin = await db.user.findFirstOrThrow({
    where: { role: "ADMIN", isActive: true },
    orderBy: { lastLoginAt: "desc" },
    select: { id: true },
  });
  if (mode === "supplement") {
    const count = Number(countText);
    if (!Number.isInteger(count) || count < 1 || count > 40)
      throw new Error("INVALID_ARGUMENT");
    await supplementPhaseD(admin.id, count);
  } else if (mode === undefined) {
    await runPhaseD(admin.id);
  } else {
    throw new Error("INVALID_MODE");
  }
  console.log(JSON.stringify(await phaseDUsage()));
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "PHASE_D_FAILED");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
