import { z } from "zod";
import { db } from "@/lib/db";
import { validateGeneratedQuestion } from "@/schemas/ai-generation";
import { codeReview, similarity } from "@/services/phase20-service";

/**
 * ハイブリッド方式（2026-11-29 オーナー決定）: Claude Code セッションで執筆した問題を取り込む。
 *
 * 流れ: セッションで執筆（JSON）→ 本サービスで機械チェックして DRAFT 登録
 *       → API で独立した最終レビュー（phase25）→ 既存の公開スクリプト。
 * 一次レビュー（API の Sonnet）の代わりに、生成パイプラインと同じ機械チェックを通す。
 */

export const AUTHORED_PREFIX = "authored-v1";
export const AUTHORED_MODEL_LABEL = "claude-code-session";

/** 出典として認める公式ドメイン（ベンダー公式のドキュメント・認定ページのみ）。 */
export const OFFICIAL_SOURCE_HOSTS = [
  "help.salesforce.com",
  "trailhead.salesforce.com",
  "developer.salesforce.com",
  "architect.salesforce.com",
  "aws.amazon.com",
  "docs.aws.amazon.com",
  "learn.microsoft.com",
  "azure.microsoft.com",
  "cloud.google.com",
  "success.outsystems.com",
  // 国内資格: IPA（ITパスポート・基本情報・情報セキュリティマネジメント）と JDLA（G検定）
  "ipa.go.jp",
  "jdla.org",
  // 国内資格の法令・ガイドライン問題の出典（e-Gov 法令検索、個人情報保護委員会、経済産業省、NISC）
  "elaws.e-gov.go.jp",
  "ppc.go.jp",
  "meti.go.jp",
  "nisc.go.jp",
  // Databricks（docs.databricks.com・認定ページ）
  "docs.databricks.com",
  "databricks.com",
  // Cisco（CCNA の試験トピック・製品ドキュメント）
  "cisco.com",
  // LPI-Japan（LinuC の出題範囲）
  "linuc.org",
  "lpi.or.jp",
  // Linux の公式マニュアル（LinuC の出典）
  "man7.org",
  "kernel.org",
];

export function isOfficialSourceUrl(value: string) {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      OFFICIAL_SOURCE_HOSTS.some(
        (host) => url.hostname === host || url.hostname.endsWith(`.${host}`),
      )
    );
  } catch {
    return false;
  }
}

const choiceSchema = z.object({
  choiceText: z.string().min(1),
  isCorrect: z.boolean(),
  explanation: z.string().min(1),
  sortOrder: z.number().int().min(1).max(4),
});

const authoredQuestionSchema = z.object({
  categorySlug: z.string().min(1),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]),
  questionType: z.enum(["SINGLE", "MULTIPLE"]),
  correctChoiceCount: z.number().int().min(1).max(3),
  questionText: z.string().min(1),
  explanation: z.string().min(1),
  choices: z.array(choiceSchema).length(4),
  tags: z.array(z.string().min(1)).max(8).default([]),
  /** 執筆時に確認した公式資料（任意。指定する場合は公式ドメインのみ）。 */
  sourceUrl: z.string().optional(),
});

export const authoredFileSchema = z.object({
  certificationSlug: z.string().min(1),
  /** バッチの識別子（例: "batch-01"）。同じ資格内で一意にする。 */
  batchLabel: z.string().regex(/^[a-z0-9-]{1,40}$/),
  /** 執筆に使ったモデル（例: "claude-opus-5-5"）。記録用。 */
  authorModel: z.string().min(1),
  questions: z.array(authoredQuestionSchema).min(1).max(20),
});

export type AuthoredFile = z.infer<typeof authoredFileSchema>;
export type AuthoredQuestion = z.infer<typeof authoredQuestionSchema>;

export const authoredPromptVersion = (slug: string, batchLabel: string) =>
  `${AUTHORED_PREFIX}:${slug}:${batchLabel}`;

/**
 * 機械チェック（API を使わない一次チェック）。
 * 生成パイプラインの codeReview に加え、分野の存在、業務バリデーション、
 * 既存問題・同一ファイル内の重複、出典 URL の公式ドメインを確認する。
 */
export function checkAuthoredQuestions(
  questions: AuthoredQuestion[],
  context: {
    certificationId: string;
    categories: Map<string, string>;
    existingTexts: string[];
  },
) {
  return questions.map((question, index) => {
    const reasons = codeReview(question);
    const duplicate =
      context.existingTexts.some(
        (text) => similarity(text, question.questionText) >= 0.72,
      ) ||
      questions.some(
        (other, otherIndex) =>
          otherIndex < index &&
          similarity(other.questionText, question.questionText) >= 0.72,
      );
    if (duplicate) reasons.push("DUPLICATE_OR_SIMILAR");
    if (question.sourceUrl && !isOfficialSourceUrl(question.sourceUrl))
      reasons.push("SOURCE_URL_NOT_OFFICIAL");
    const categoryId = context.categories.get(question.categorySlug);
    if (!categoryId) reasons.push("UNKNOWN_CATEGORY");
    else {
      const parsed = validateGeneratedQuestion(
        { ...question, certificationId: context.certificationId, categoryId },
        { certificationId: context.certificationId, categoryId },
      );
      if (!parsed.success) reasons.push(`BUSINESS_VALIDATION:${parsed.error}`);
    }
    return { index, categoryId, reasons };
  });
}

export async function importAuthoredFile(
  file: AuthoredFile,
  adminId: string,
  options: { dryRun: boolean },
) {
  const certification = await db.certification.findUniqueOrThrow({
    where: { slug: file.certificationSlug },
    select: {
      id: true,
      vendorId: true,
      categories: { select: { id: true, slug: true } },
    },
  });
  const promptVersion = authoredPromptVersion(
    file.certificationSlug,
    file.batchLabel,
  );
  const already = await db.questionGenerationBatch.findFirst({
    where: { certificationId: certification.id, promptVersion },
    select: { id: true },
  });
  if (already) throw new Error(`BATCH_ALREADY_IMPORTED:${promptVersion}`);
  const existingTexts = (
    await db.question.findMany({
      where: {
        deletedAt: null,
        certification: { vendorId: certification.vendorId },
      },
      select: { questionText: true },
    })
  ).map(({ questionText }) => questionText);
  const checks = checkAuthoredQuestions(file.questions, {
    certificationId: certification.id,
    categories: new Map(
      certification.categories.map(({ slug, id }) => [slug, id]),
    ),
    existingTexts,
  });
  const passed = checks.filter(({ reasons }) => reasons.length === 0);
  const rejected = checks.filter(({ reasons }) => reasons.length > 0);
  if (options.dryRun || passed.length === 0)
    return { promptVersion, imported: 0, rejected, dryRun: options.dryRun };

  const imported = await db.$transaction(async (tx) => {
    const batch = await tx.questionGenerationBatch.create({
      data: {
        certificationId: certification.id,
        createdById: adminId,
        status: "COMPLETED",
        targetCount: file.questions.length,
        acceptedCount: passed.length,
        rejectedCount: rejected.length,
        maxApiCalls: 0,
        budgetMicrosUsd: 0,
        model: `${AUTHORED_MODEL_LABEL}:${file.authorModel}`,
        promptVersion,
        startedAt: new Date(),
        completedAt: new Date(),
      },
    });
    for (const { index, categoryId } of passed) {
      const question = file.questions[index];
      await tx.question.create({
        data: {
          certificationId: certification.id,
          categoryId: categoryId!,
          questionText: question.questionText,
          questionType: question.questionType,
          correctChoiceCount: question.correctChoiceCount,
          difficulty: question.difficulty,
          explanation: question.explanation,
          sourceUrl: question.sourceUrl ?? null,
          sourceNote:
            "Claude Code セッションで公式資料を参照して執筆。機械チェック後、APIの独立最終レビューで判定。",
          verifiedAt: null,
          generationSource: "AI",
          generatedAt: new Date(),
          aiModel: `${AUTHORED_MODEL_LABEL}:${file.authorModel}`,
          generationPromptVersion: promptVersion,
          status: "DRAFT",
          createdById: adminId,
          updatedById: adminId,
          generationBatchId: batch.id,
          // 一次チェック（機械）は通過。品質スコアは最終レビュー後に反映する。
          aiQualityReviewStatus: "PASSED",
          qualityScore: null,
          choices: { create: question.choices },
          tags: {
            create: question.tags.map((name) => ({
              tag: { connectOrCreate: { where: { name }, create: { name } } },
            })),
          },
        },
      });
    }
    return passed.length;
  });
  return { promptVersion, imported, rejected, dryRun: false };
}

/**
 * 最終レビューのスコアを品質スコアとして反映する（公開スクリプトは qualityScore >= 87 を要求する）。
 */
export async function applyFinalReviewScores(
  certificationSlug: string,
  reviewPromptVersion: string,
) {
  const items = await db.finalReviewItem.findMany({
    where: {
      score: { not: null },
      batch: { promptVersion: reviewPromptVersion },
      question: {
        certification: { slug: certificationSlug },
        generationPromptVersion: {
          startsWith: `${AUTHORED_PREFIX}:${certificationSlug}:`,
        },
        status: "DRAFT",
      },
    },
    select: { questionId: true, score: true },
  });
  for (const { questionId, score } of items)
    await db.question.update({
      where: { id: questionId },
      data: { qualityScore: score },
    });
  return items.length;
}
