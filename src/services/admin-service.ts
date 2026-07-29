import { db } from "@/lib/db";
import type {
  CategoryInput,
  CertificationInput,
  QuestionInput,
} from "@/schemas/admin";
import type { Actor } from "@/lib/permissions";
import { canEditQuestion, canPublishQuestion } from "@/lib/permissions";

export type AdminActor = Pick<Actor, "id" | "role"> &
  Partial<Pick<Actor, "isActive" | "version">>;
export class AdminServiceError extends Error {
  constructor(public readonly code: string) {
    super(code);
    this.name = "AdminServiceError";
  }
}
function assertAdmin(actor: AdminActor) {
  if (actor.isActive === false || actor.role !== "ADMIN")
    throw new AdminServiceError("FORBIDDEN");
}
function assertEditor(actor: AdminActor) {
  if (actor.isActive === false || !canEditQuestion(actor.role))
    throw new AdminServiceError("FORBIDDEN");
}

export async function getAdminDashboard(actor: AdminActor) {
  assertEditor(actor);
  const emptyAiTutorUsage = {
    _count: { id: 0 },
    _sum: {
      inputTokens: null,
      outputTokens: null,
      totalTokens: null,
      cachedInputTokens: null,
      reasoningTokens: null,
    },
  };
  const aiTutorUsageQuery =
    actor.role === "ADMIN"
      ? (db.aiTutorUsage?.aggregate({
          _count: { id: true },
          _sum: {
            inputTokens: true,
            outputTokens: true,
            totalTokens: true,
            cachedInputTokens: true,
            reasoningTokens: true,
          },
        }) ?? Promise.resolve(emptyAiTutorUsage))
      : Promise.resolve(emptyAiTutorUsage);
  const since = new Date(Date.now() - 7 * 86400000);
  const [published, draft, review, stale, recent, aiTutorUsage, operations] =
    await Promise.all([
      db.question.count({ where: { status: "PUBLISHED", deletedAt: null } }),
      db.question.count({ where: { status: "DRAFT", deletedAt: null } }),
      db.question.count({ where: { status: "IN_REVIEW", deletedAt: null } }),
      db.question.count({
        where: {
          status: "PUBLISHED",
          deletedAt: null,
          OR: [
            { verifiedAt: null },
            { verifiedAt: { lt: new Date(Date.now() - 180 * 86400000) } },
          ],
        },
      }),
      db.question.findMany({
        where: { deletedAt: null },
        orderBy: { updatedAt: "desc" },
        take: 5,
        select: { id: true, questionText: true, status: true, updatedAt: true },
      }),
      aiTutorUsageQuery,
      actor.role === "ADMIN"
        ? Promise.all([
            db.contactInquiry.count({ where: { createdAt: { gte: since } } }),
            db.contactInquiry.count({
              where: { status: { in: ["NEW", "IN_PROGRESS"] } },
            }),
            db.questionFeedback.count({ where: { status: "PENDING" } }),
            db.user.count({ where: { createdAt: { gte: since } } }),
            db.practiceSession.count({ where: { createdAt: { gte: since } } }),
            db.billingSubscription.count({
              where: { status: { in: ["ACTIVE", "TRIALING"] } },
            }),
            db.stripeWebhookEvent.count({
              where: { processingStatus: "FAILED" },
            }),
          ]).then(
            ([
              newInquiries,
              openInquiries,
              feedbacks,
              newUsers,
              sessions,
              sandboxSubscriptions,
              webhookFailures,
            ]) => ({
              newInquiries,
              openInquiries,
              feedbacks,
              newUsers,
              sessions,
              sandboxSubscriptions,
              webhookFailures,
            }),
          )
        : Promise.resolve(null),
    ]);
  return { published, draft, review, stale, recent, aiTutorUsage, operations };
}

export async function listCertifications(actor: AdminActor) {
  assertEditor(actor);
  return db.certification.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { categories: true, questions: true } } },
  });
}
export async function saveCertification(
  actor: AdminActor,
  input: Omit<
    CertificationInput,
    "trailheadUrl" | "releaseName" | "updateMemo" | "showUpdateBadge"
  > &
    Partial<
      Pick<
        CertificationInput,
        "trailheadUrl" | "releaseName" | "updateMemo" | "showUpdateBadge"
      >
    >,
  id?: string,
) {
  assertAdmin(actor);
  const data = {
    ...input,
    officialUrl: input.officialUrl || null,
    trailheadUrl: input.trailheadUrl || null,
    releaseName: input.releaseName || null,
    updateMemo: input.updateMemo || null,
    showUpdateBadge: input.showUpdateBadge ?? false,
    outlineVerifiedAt: input.outlineVerifiedAt
      ? new Date(input.outlineVerifiedAt)
      : null,
  };
  return id
    ? db.certification.update({ where: { id }, data })
    : db.certification.create({ data });
}
export async function deleteCertification(actor: AdminActor, id: string) {
  assertAdmin(actor);
  try {
    await db.certification.delete({ where: { id } });
  } catch {
    throw new AdminServiceError("RESOURCE_IN_USE_OR_NOT_FOUND");
  }
}

export async function listCategories(actor: AdminActor) {
  assertEditor(actor);
  return db.category.findMany({
    orderBy: [{ certification: { sortOrder: "asc" } }, { sortOrder: "asc" }],
    include: {
      certification: { select: { id: true, name: true } },
      _count: { select: { questions: true } },
    },
  });
}
export async function saveCategory(
  actor: AdminActor,
  input: CategoryInput,
  id?: string,
) {
  assertAdmin(actor);
  const certification = await db.certification.findUnique({
    where: { id: input.certificationId },
    select: { id: true },
  });
  if (!certification) throw new AdminServiceError("INVALID_CERTIFICATION");
  const data = {
    ...input,
    outlineVerifiedAt: input.outlineVerifiedAt
      ? new Date(input.outlineVerifiedAt)
      : null,
  };
  return id
    ? db.category.update({ where: { id }, data })
    : db.category.create({ data });
}
export async function deleteCategory(actor: AdminActor, id: string) {
  assertAdmin(actor);
  try {
    await db.category.delete({ where: { id } });
  } catch {
    throw new AdminServiceError("RESOURCE_IN_USE_OR_NOT_FOUND");
  }
}

export async function listAdminQuestions(
  actor: AdminActor,
  filters: {
    q?: string;
    certificationId?: string;
    categoryId?: string;
    status?: string;
    difficulty?: string;
    stale?: boolean;
    page: number;
  },
) {
  assertEditor(actor);
  const take = 50;
  const where = {
    deletedAt: null,
    questionText: filters.q
      ? { contains: filters.q, mode: "insensitive" as const }
      : undefined,
    certificationId: filters.certificationId || undefined,
    categoryId: filters.categoryId || undefined,
    status: (filters.status || undefined) as
      "DRAFT" | "IN_REVIEW" | "PUBLISHED" | "ARCHIVED" | undefined,
    difficulty: (filters.difficulty || undefined) as
      "EASY" | "MEDIUM" | "HARD" | undefined,
    OR: filters.stale
      ? [
          { verifiedAt: null },
          { verifiedAt: { lt: new Date(Date.now() - 180 * 86400000) } },
        ]
      : undefined,
  };
  const total = await db.question.count({ where });
  const pages = Math.max(1, Math.ceil(total / take));
  const page = Math.min(filters.page, pages);
  const items = await db.question.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    skip: (page - 1) * take,
    take,
    include: {
      certification: { select: { name: true } },
      category: { select: { name: true } },
    },
  });
  return { items, total, page, pages };
}

async function validateQuestionRelations(input: QuestionInput) {
  const category = await db.category.findFirst({
    where: { id: input.categoryId, certificationId: input.certificationId },
    select: { id: true },
  });
  if (!category) throw new AdminServiceError("INVALID_CATEGORY");
}
function questionData(
  input: QuestionInput,
  actor: AdminActor,
  current?: { isMockExamEligible: boolean; mockExamWeight: number },
) {
  return {
    certificationId: input.certificationId,
    categoryId: input.categoryId,
    questionText: input.questionText,
    questionType: input.questionType,
    correctChoiceCount: input.correctChoiceCount,
    difficulty: input.difficulty,
    explanation: input.explanation,
    sourceUrl: input.sourceUrl || null,
    sourceNote: input.sourceNote || null,
    verifiedAt: input.verifiedAt ? new Date(input.verifiedAt) : null,
    status: input.status,
    updatedById: actor.id,
    reviewedAt: input.status === "PUBLISHED" ? new Date() : null,
    reviewedById: input.status === "PUBLISHED" ? actor.id : null,
    isMockExamEligible:
      actor.role === "ADMIN"
        ? input.isMockExamEligible
        : (current?.isMockExamEligible ?? false),
    mockExamWeight:
      actor.role === "ADMIN"
        ? input.mockExamWeight
        : (current?.mockExamWeight ?? 1),
  };
}

export async function createAdminQuestion(
  actor: AdminActor,
  input: QuestionInput,
) {
  assertEditor(actor);
  if (
    !canPublishQuestion(actor.role) &&
    !["DRAFT", "IN_REVIEW"].includes(input.status)
  )
    throw new AdminServiceError("PUBLISH_FORBIDDEN");
  await validateQuestionRelations(input);
  return db.question.create({
    data: {
      ...questionData(input, actor),
      createdById: actor.id,
      generationSource: "MANUAL",
      choices: { create: input.choices },
      tags: {
        create: input.tags.map((name) => ({
          tag: { connectOrCreate: { where: { name }, create: { name } } },
        })),
      },
    },
    select: { id: true, version: true },
  });
}

export async function getAdminQuestion(actor: AdminActor, id: string) {
  assertEditor(actor);
  const item = await db.question.findFirst({
    where: { id, deletedAt: null },
    include: {
      choices: { orderBy: { sortOrder: "asc" } },
      tags: { include: { tag: true } },
    },
  });
  if (!item) throw new AdminServiceError("NOT_FOUND");
  return item;
}

export async function updateAdminQuestion(
  actor: AdminActor,
  id: string,
  input: QuestionInput,
) {
  assertEditor(actor);
  await validateQuestionRelations(input);
  if (!input.version) throw new AdminServiceError("VERSION_REQUIRED");
  const current = await db.question.findFirst({
    where: { id, deletedAt: null },
    include: {
      choices: { orderBy: { sortOrder: "asc" } },
      _count: { select: { answers: true } },
    },
  });
  if (!current) throw new AdminServiceError("NOT_FOUND");
  if (
    !canPublishQuestion(actor.role) &&
    (current.status === "PUBLISHED" ||
      current.status === "ARCHIVED" ||
      !["DRAFT", "IN_REVIEW"].includes(input.status))
  )
    throw new AdminServiceError("PUBLISH_FORBIDDEN");
  if (current.version !== input.version)
    throw new AdminServiceError("VERSION_CONFLICT");
  const changed =
    JSON.stringify(
      current.choices.map(
        ({ choiceText, isCorrect, explanation, sortOrder }) => ({
          choiceText,
          isCorrect,
          explanation: explanation ?? "",
          sortOrder,
        }),
      ),
    ) !== JSON.stringify(input.choices);
  if (changed && current._count.answers > 0)
    throw new AdminServiceError("QUESTION_HAS_ANSWERS");
  const result = await db.question.updateMany({
    where: { id, version: input.version },
    data: {
      ...questionData(input, actor, current),
      version: { increment: 1 },
    },
  });
  if (!result.count) throw new AdminServiceError("VERSION_CONFLICT");
  if (changed) {
    await db.$transaction([
      db.choice.deleteMany({ where: { questionId: id } }),
      db.choice.createMany({
        data: input.choices.map((choice) => ({ ...choice, questionId: id })),
      }),
    ]);
  }
  await db.questionTag.deleteMany({ where: { questionId: id } });
  for (const name of input.tags) {
    const tag = await db.tag.upsert({
      where: { name },
      update: {},
      create: { name },
    });
    await db.questionTag.create({ data: { questionId: id, tagId: tag.id } });
  }
  return { id, version: input.version + 1 };
}
export async function archiveAdminQuestion(actor: AdminActor, id: string) {
  assertAdmin(actor);
  const result = await db.question.updateMany({
    where: { id, deletedAt: null },
    data: { status: "ARCHIVED", deletedAt: new Date(), updatedById: actor.id },
  });
  if (!result.count) throw new AdminServiceError("NOT_FOUND");
}
