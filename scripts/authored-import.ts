/**
 * ハイブリッド方式: Claude Code セッションで執筆した問題（JSON）を機械チェックして DRAFT 登録する。
 * API は呼ばない（費用なし）。書式は docs/QUESTION_AUTHORING.md を参照。
 *
 * 確認だけ: npx tsx scripts/authored-import.ts content/authored/<slug>/batch-01.json --dry-run
 * 登録:     npx tsx scripts/authored-import.ts content/authored/<slug>/batch-01.json
 */
import "dotenv/config";
import { readFileSync } from "node:fs";
import { db } from "../src/lib/db";
import {
  authoredFileSchema,
  importAuthoredFile,
} from "../src/services/authored-import-service";

async function main() {
  const args = process.argv.slice(2);
  const path = args.find((arg) => !arg.startsWith("--"));
  if (!path) throw new Error("FILE_REQUIRED");
  const parsed = authoredFileSchema.safeParse(
    JSON.parse(readFileSync(path, "utf8")),
  );
  if (!parsed.success) {
    console.error(JSON.stringify(parsed.error.issues.slice(0, 10), null, 2));
    throw new Error("INVALID_AUTHORED_FILE");
  }
  const admin = await db.user.findFirstOrThrow({
    where: { role: "ADMIN", isActive: true },
    orderBy: { lastLoginAt: "desc" },
    select: { id: true },
  });
  const result = await importAuthoredFile(parsed.data, admin.id, {
    dryRun: args.includes("--dry-run"),
  });
  console.log(
    JSON.stringify(
      {
        ...result,
        rejected: result.rejected.map(({ index, reasons }) => ({
          index,
          questionText: parsed.data.questions[index].questionText.slice(0, 60),
          reasons,
        })),
      },
      null,
      2,
    ),
  );
}

main()
  .catch((error) => {
    console.error(
      error instanceof Error ? error.message : "AUTHORED_IMPORT_FAILED",
    );
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
