/**
 * セッション完結方式のレビュー（API を使わない）。
 *
 * 1. 書き出し: npx tsx scripts/session-review.ts export <slug> <out.json>
 *    未レビューの下書きを、執筆の経緯を含めずに書き出す（レビュー役に渡す）。
 * 2. 記録:     npx tsx scripts/session-review.ts record <review.json>
 *    レビュー役（別コンテキスト）の判定を最終レビュー記録として保存し、品質スコアに反映する。
 *
 * レビュー結果の書式は docs/QUESTION_AUTHORING.md を参照。
 */
import "dotenv/config";
import { readFileSync, writeFileSync } from "node:fs";
import { db } from "../src/lib/db";
import {
  exportDraftsForReview,
  recordSessionReview,
  sessionReviewFileSchema,
} from "../src/services/session-review-service";

async function main() {
  const [mode, ...rest] = process.argv.slice(2);
  if (mode === "export") {
    const [slug, out] = rest;
    if (!slug || !out) throw new Error("USAGE: export <slug> <out.json>");
    const drafts = await exportDraftsForReview(slug);
    writeFileSync(
      out,
      JSON.stringify({ certificationSlug: slug, questions: drafts }, null, 2),
    );
    console.log(JSON.stringify({ slug, exported: drafts.length, out }));
    return;
  }
  if (mode === "record") {
    const [path] = rest;
    if (!path) throw new Error("USAGE: record <review.json>");
    const parsed = sessionReviewFileSchema.safeParse(
      JSON.parse(readFileSync(path, "utf8")),
    );
    if (!parsed.success) {
      console.error(JSON.stringify(parsed.error.issues.slice(0, 10), null, 2));
      throw new Error("INVALID_REVIEW_FILE");
    }
    const admin = await db.user.findFirstOrThrow({
      where: { role: "ADMIN", isActive: true },
      orderBy: { lastLoginAt: "desc" },
      select: { id: true },
    });
    console.log(
      JSON.stringify(await recordSessionReview(parsed.data, admin.id), null, 2),
    );
    return;
  }
  throw new Error("MODE_REQUIRED: export | record");
}

main()
  .catch((error) => {
    console.error(
      error instanceof Error ? error.message : "SESSION_REVIEW_FAILED",
    );
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
