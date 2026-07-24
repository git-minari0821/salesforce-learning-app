import { db } from "@/lib/db";
import type { AdminActor } from "@/services/admin-service";
import type {
  Phase22PublishInput,
  Phase22ReviewDecisionInput,
} from "@/schemas/phase22-review";
import {
  PHASE22_ADMINISTRATOR_SLUG,
  phase22CandidateIds,
} from "@/data/phase22-review-candidates";

export class Phase22ReviewError extends Error {
  constructor(public readonly code: string) {
    super(code);
    this.name = "Phase22ReviewError";
  }
}

function assertAdmin(actor: AdminActor) {
  if (actor.role !== "ADMIN" || actor.isActive === false)
    throw new Phase22ReviewError("FORBIDDEN");
}

export async function setPhase22ReviewDecision(
  actor: AdminActor,
  input: Phase22ReviewDecisionInput,
) {
  assertAdmin(actor);
  return db.$transaction(async (tx) => {
    const question = await tx.question.findFirst({
      where: {
        id: input.questionId,
        certification: { slug: PHASE22_ADMINISTRATOR_SLUG },
        generationBatchId: { not: null },
        status: "DRAFT",
        deletedAt: null,
      },
      select: {
        id: true,
        version: true,
        status: true,
        verifiedAt: true,
        isMockExamEligible: true,
      },
    });
    if (!question) throw new Phase22ReviewError("NOT_FOUND");
    if (question.version !== input.version)
      throw new Phase22ReviewError("VERSION_CONFLICT");

    const now = new Date();
    const updated = await tx.question.updateMany({
      where: {
        id: question.id,
        version: input.version,
        status: "DRAFT",
      },
      data: {
        manualReviewStatus: input.decision,
        manualReviewNote: input.note.trim() || null,
        manualReviewedAt: now,
        manualReviewedById: actor.id,
        version: { increment: 1 },
      },
    });
    if (!updated.count) throw new Phase22ReviewError("VERSION_CONFLICT");
    await tx.questionPublicationAudit.create({
      data: {
        actorUserId: actor.id,
        questionId: question.id,
        actionType: "REVIEW_DECISION_CHANGED",
        previousStatus: question.status,
        newStatus: question.status,
        previousVerifiedAt: question.verifiedAt,
        newVerifiedAt: question.verifiedAt,
        previousIsMockExamEligible: question.isMockExamEligible,
        newIsMockExamEligible: question.isMockExamEligible,
      },
    });
    return { version: input.version + 1 };
  });
}

export async function publishPhase22Questions(
  actor: AdminActor,
  input: Phase22PublishInput,
) {
  assertAdmin(actor);
  const approvedIds = new Set<string>(phase22CandidateIds);
  if (input.items.some(({ questionId }) => !approvedIds.has(questionId)))
    throw new Phase22ReviewError("UNAPPROVED_ID");

  return db.$transaction(
    async (tx) => {
      const questions = await tx.question.findMany({
        where: {
          id: { in: input.items.map(({ questionId }) => questionId) },
          certification: { slug: PHASE22_ADMINISTRATOR_SLUG },
          generationBatchId: { not: null },
          status: "DRAFT",
          manualReviewStatus: "ACCEPTED",
          aiQualityReviewStatus: "PASSED",
          deletedAt: null,
        },
        select: {
          id: true,
          version: true,
          status: true,
          verifiedAt: true,
          isMockExamEligible: true,
        },
      });
      if (questions.length !== input.items.length)
        throw new Phase22ReviewError("INVALID_SELECTION");
      const requestedVersions = new Map(
        input.items.map(({ questionId, version }) => [questionId, version]),
      );
      if (
        questions.some(
          ({ id, version }) => requestedVersions.get(id) !== version,
        )
      )
        throw new Phase22ReviewError("VERSION_CONFLICT");

      const now = new Date();
      for (const question of questions) {
        const updated = await tx.question.updateMany({
          where: {
            id: question.id,
            version: question.version,
            status: "DRAFT",
            manualReviewStatus: "ACCEPTED",
          },
          data: {
            status: "PUBLISHED",
            verifiedAt: now,
            reviewedAt: now,
            reviewedById: actor.id,
            isMockExamEligible: true,
            version: { increment: 1 },
          },
        });
        if (!updated.count) throw new Phase22ReviewError("VERSION_CONFLICT");
        await tx.questionPublicationAudit.create({
          data: {
            actorUserId: actor.id,
            questionId: question.id,
            actionType: "PUBLISHED_FOR_MOCK_EXAM",
            previousStatus: question.status,
            newStatus: "PUBLISHED",
            previousVerifiedAt: question.verifiedAt,
            newVerifiedAt: now,
            previousIsMockExamEligible: question.isMockExamEligible,
            newIsMockExamEligible: true,
          },
        });
      }
      return { publishedCount: questions.length };
    },
    { isolationLevel: "Serializable" },
  );
}
