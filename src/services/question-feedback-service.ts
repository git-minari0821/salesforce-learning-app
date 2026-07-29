import { db } from "@/lib/db";

export class QuestionFeedbackError extends Error {
  constructor(public readonly code: string) {
    super(code);
  }
}

export async function createQuestionFeedback(
  userId: string,
  input: {
    questionId: string;
    answerId: string;
    reason:
      | "POSSIBLE_WRONG_ANSWER"
      | "UNCLEAR_EXPLANATION"
      | "AMBIGUOUS_QUESTION"
      | "UNNATURAL_CHOICES"
      | "POSSIBLY_OUTDATED"
      | "DUPLICATE"
      | "OTHER";
    comment: string;
  },
) {
  const answered = await db.answer.findFirst({
    where: { id: input.answerId, userId, questionId: input.questionId },
    select: { id: true },
  });
  if (!answered) throw new QuestionFeedbackError("NOT_ANSWERED");
  const latest = await db.questionFeedback.findFirst({
    where: { userId, questionId: input.questionId },
    orderBy: { createdAt: "desc" },
    select: { reason: true, comment: true, createdAt: true },
  });
  if (
    latest &&
    latest.reason === input.reason &&
    (latest.comment ?? "") === input.comment &&
    Date.now() - latest.createdAt.getTime() < 10 * 60_000
  )
    throw new QuestionFeedbackError("DUPLICATE");
  return db.questionFeedback.create({
    data: {
      userId,
      questionId: input.questionId,
      answerId: answered.id,
      reason: input.reason,
      comment: input.comment || null,
    },
    select: { id: true, status: true, createdAt: true },
  });
}

export async function listQuestionFeedbacks() {
  return db.questionFeedback.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      question: {
        select: {
          id: true,
          questionText: true,
          certification: { select: { name: true } },
        },
      },
      statusLogs: { orderBy: { createdAt: "desc" }, take: 5 },
    },
  });
}

export async function updateQuestionFeedbackStatus(
  actorUserId: string,
  input: {
    feedbackId: string;
    status: "PENDING" | "INVESTIGATING" | "RESOLVED" | "REJECTED";
    note: string;
  },
) {
  return db.$transaction(async (tx) => {
    const current = await tx.questionFeedback.findUnique({
      where: { id: input.feedbackId },
    });
    if (!current) throw new QuestionFeedbackError("NOT_FOUND");
    const updated = await tx.questionFeedback.update({
      where: { id: current.id },
      data: { status: input.status },
    });
    await tx.questionFeedbackStatusLog.create({
      data: {
        feedbackId: current.id,
        actorUserId,
        previousStatus: current.status,
        newStatus: input.status,
        note: input.note || null,
      },
    });
    return updated;
  });
}
