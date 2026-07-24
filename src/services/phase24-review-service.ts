import { db } from "@/lib/db";
import type { AdminActor } from "@/services/admin-service";
import type {
  Phase24PreviewInput,
  Phase24ReviewDecisionInput,
} from "@/schemas/phase24-review";

export const PHASE24_REVIEW_UNIT_SIZE = 30;
export const PHASE23_PROMPT_PREFIX = "phase23-2026-07-v1";

export class Phase24ReviewError extends Error {
  constructor(public readonly code: string) {
    super(code);
    this.name = "Phase24ReviewError";
  }
}

type SimilarityInput = {
  id: string;
  questionText: string;
  choices: { choiceText: string; isCorrect: boolean }[];
};

export function normalizeReviewText(value: string) {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[0-9０-９]+/g, "#")
    .replace(/(株式会社|有限会社|会社|組織|企業|担当者|管理者|ユーザー)/g, "")
    .replace(/[\s、。,.!?！？:：;；()[\]「」『』"'`]/g, "");
}

function ngrams(value: string, size = 3) {
  const normalized = normalizeReviewText(value);
  if (normalized.length <= size) return new Set([normalized]);
  return new Set(
    Array.from({ length: normalized.length - size + 1 }, (_, index) =>
      normalized.slice(index, index + size),
    ),
  );
}

export function jaccardSimilarity(left: string, right: string) {
  const a = ngrams(left);
  const b = ngrams(right);
  if (!a.size || !b.size) return 0;
  let intersection = 0;
  for (const value of a) if (b.has(value)) intersection += 1;
  return intersection / (a.size + b.size - intersection);
}

function correctSignature(question: SimilarityInput) {
  return question.choices
    .filter(({ isCorrect }) => isCorrect)
    .map(({ choiceText }) => normalizeReviewText(choiceText))
    .sort()
    .join("|");
}

function choiceSignature(question: SimilarityInput) {
  return question.choices
    .map(({ choiceText }) => normalizeReviewText(choiceText))
    .sort()
    .join("|");
}

export function semanticSimilarity(
  left: SimilarityInput,
  right: SimilarityInput,
) {
  const stem = jaccardSimilarity(left.questionText, right.questionText);
  const correct = jaccardSimilarity(
    correctSignature(left),
    correctSignature(right),
  );
  const choices = jaccardSimilarity(
    choiceSignature(left),
    choiceSignature(right),
  );
  return {
    stem,
    correct,
    choices,
    score: stem * 0.6 + correct * 0.25 + choices * 0.15,
  };
}

function contentWarnings(question: {
  questionText: string;
  questionType: string;
  correctChoiceCount: number;
  explanation: string;
  qualityScore: number | null;
  aiQualityReviewStatus: string;
  choices: {
    choiceText: string;
    explanation: string | null;
    isCorrect: boolean;
  }[];
}) {
  const warnings: string[] = [];
  const normalizedChoices = question.choices.map(({ choiceText }) =>
    normalizeReviewText(choiceText),
  );
  const correct = question.choices.filter(({ isCorrect }) => isCorrect).length;
  if (question.choices.length !== 4) warnings.push("選択肢が4件ではありません");
  if (
    new Set(normalizedChoices).size !== normalizedChoices.length ||
    normalizedChoices.some((choice, index) =>
      normalizedChoices.some(
        (other, otherIndex) =>
          index !== otherIndex &&
          choice.length > 8 &&
          jaccardSimilarity(choice, other) >= 0.72,
      ),
    )
  )
    warnings.push("選択肢に重複または強い意味的類似があります");
  if (
    correct !== question.correctChoiceCount ||
    (question.questionType === "SINGLE" && correct !== 1) ||
    (question.questionType === "MULTIPLE" && correct < 2)
  )
    warnings.push("正解数の整合性が取れていません");
  if (
    question.explanation.trim().length < 80 ||
    question.choices.some(
      ({ explanation }) => (explanation?.trim().length ?? 0) < 20,
    )
  )
    warnings.push("総合解説または選択肢別解説が短すぎます");
  const lengths = question.choices.map(({ choiceText }) => choiceText.length);
  if (Math.max(...lengths) / Math.max(1, Math.min(...lengths)) > 2.4)
    warnings.push("選択肢の長さに大きな偏りがあります");
  if (
    /(ワークフロールール|workflow rule|salesforce classic|classic専用|beta|pilot|ベータ|パイロット)/i.test(
      `${question.questionText} ${question.explanation}`,
    )
  )
    warnings.push("旧機能・Classic・Beta/Pilotの可能性があります");
  if (
    question.aiQualityReviewStatus !== "PASSED" ||
    (question.qualityScore ?? 0) < 87
  )
    warnings.push("Phase23品質基準を満たしていません");
  return warnings;
}

function assertAdmin(actor: AdminActor) {
  if (actor.role !== "ADMIN" || !actor.isActive)
    throw new Phase24ReviewError("FORBIDDEN");
}

const candidateWhere = {
  generationBatch: { promptVersion: { startsWith: PHASE23_PROMPT_PREFIX } },
  generationSource: "AI" as const,
  status: "DRAFT" as const,
  verifiedAt: null,
  reviewedAt: null,
  isMockExamEligible: false,
  aiQualityReviewStatus: "PASSED" as const,
  qualityScore: { gte: 87 },
  deletedAt: null,
};

export async function getPhase24ReviewData(
  certificationSlug?: string,
  requestedUnit = 1,
) {
  const certifications = await db.certification.findMany({
    where: {
      questions: { some: candidateWhere },
    },
    orderBy: { sortOrder: "asc" },
    select: {
      id: true,
      slug: true,
      name: true,
      _count: { select: { questions: { where: candidateWhere } } },
    },
  });
  const selected =
    certifications.find(({ slug }) => slug === certificationSlug) ??
    certifications[0];
  if (!selected)
    return {
      certifications: [],
      selected: null,
      unit: 1,
      unitCount: 0,
      questions: [],
    };

  const unitCount = Math.ceil(
    selected._count.questions / PHASE24_REVIEW_UNIT_SIZE,
  );
  const unit = Math.min(Math.max(1, requestedUnit), unitCount);
  const questions = await db.question.findMany({
    where: { ...candidateWhere, certificationId: selected.id },
    orderBy: [{ generationBatchNumber: "asc" }, { id: "asc" }],
    skip: (unit - 1) * PHASE24_REVIEW_UNIT_SIZE,
    take: PHASE24_REVIEW_UNIT_SIZE,
    include: {
      certification: { select: { name: true, slug: true } },
      category: { select: { name: true } },
      choices: { orderBy: { sortOrder: "asc" } },
      finalReview: {
        select: {
          decision: true,
          score: true,
          reasons: true,
          sampleDecision: true,
          sampleMatches: true,
        },
      },
    },
  });
  const published = await db.question.findMany({
    where: {
      certificationId: selected.id,
      status: "PUBLISHED",
      deletedAt: null,
    },
    select: {
      id: true,
      questionText: true,
      choices: {
        select: { choiceText: true, isCorrect: true },
        orderBy: { sortOrder: "asc" },
      },
    },
  });
  const allCandidates = await db.question.findMany({
    where: { ...candidateWhere, certificationId: selected.id },
    select: {
      id: true,
      questionText: true,
      choices: {
        select: { choiceText: true, isCorrect: true },
        orderBy: { sortOrder: "asc" },
      },
    },
  });
  const comparisonPool = [...published, ...allCandidates];
  const enriched = questions.map((question) => {
    const matches = comparisonPool
      .filter(({ id }) => id !== question.id)
      .map((other) => ({
        id: other.id,
        ...semanticSimilarity(question, other),
      }))
      .filter(({ score, stem }) => score >= 0.52 || stem >= 0.58)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);
    return {
      ...question,
      warnings: contentWarnings(question),
      similarityWarnings: matches,
    };
  });
  return {
    certifications,
    selected,
    unit,
    unitCount,
    questions: enriched,
  };
}

export async function setPhase24ReviewDecision(
  actor: AdminActor,
  input: Phase24ReviewDecisionInput,
) {
  assertAdmin(actor);
  return db.$transaction(async (tx) => {
    const question = await tx.question.findFirst({
      where: { id: input.questionId, ...candidateWhere },
      select: {
        id: true,
        version: true,
        status: true,
        verifiedAt: true,
        isMockExamEligible: true,
      },
    });
    if (!question) throw new Phase24ReviewError("NOT_FOUND");
    if (question.version !== input.version)
      throw new Phase24ReviewError("VERSION_CONFLICT");
    const now = new Date();
    const updated = await tx.question.updateMany({
      where: { id: question.id, version: input.version, status: "DRAFT" },
      data: {
        manualReviewStatus: input.decision,
        manualReviewNote: input.note.trim() || null,
        manualReviewedAt: now,
        manualReviewedById: actor.id,
        version: { increment: 1 },
      },
    });
    if (!updated.count) throw new Phase24ReviewError("VERSION_CONFLICT");
    await tx.questionPublicationAudit.create({
      data: {
        actorUserId: actor.id,
        questionId: question.id,
        actionType: "REVIEW_DECISION_CHANGED",
        previousStatus: "DRAFT",
        newStatus: "DRAFT",
        previousVerifiedAt: null,
        newVerifiedAt: null,
        previousIsMockExamEligible: false,
        newIsMockExamEligible: false,
      },
    });
    return { version: input.version + 1 };
  });
}

export async function previewPhase24Publication(
  actor: AdminActor,
  input: Phase24PreviewInput,
) {
  assertAdmin(actor);
  const requestedVersions = new Map(
    input.items.map(({ questionId, version }) => [questionId, version]),
  );
  const questions = await db.question.findMany({
    where: {
      id: { in: input.items.map(({ questionId }) => questionId) },
      ...candidateWhere,
      manualReviewStatus: "ACCEPTED",
    },
    select: {
      id: true,
      version: true,
      category: { select: { name: true } },
      difficulty: true,
    },
  });
  if (
    questions.length !== input.items.length ||
    questions.some(({ id, version }) => requestedVersions.get(id) !== version)
  )
    throw new Phase24ReviewError("INVALID_PREVIEW");
  return {
    previewOnly: true,
    wouldPublish: questions.length,
    categoryCounts: Object.groupBy(
      questions,
      (question) => question.category.name,
    ),
    difficultyCounts: Object.groupBy(
      questions,
      (question) => question.difficulty,
    ),
  };
}
