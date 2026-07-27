import type { Prisma } from "@/generated/prisma/client";
import { randomUUID } from "node:crypto";
import { isExactMatch } from "@/lib/answer-matcher";
import { db } from "@/lib/db";
import { fisherYatesShuffle } from "@/lib/shuffle";
import { applyChoiceOrder, createChoiceOrder } from "@/lib/choice-order";
import { determineMastery, nextMasteryRound } from "@/lib/mastery";
import type {
  CreatePracticeSessionInput,
  CreateReviewSessionInput,
  SubmitAnswerInput,
} from "@/schemas/practice";

export type PracticeErrorCode =
  | "CERTIFICATION_NOT_FOUND"
  | "INVALID_CATEGORIES"
  | "NO_QUESTIONS_AVAILABLE"
  | "SESSION_NOT_FOUND"
  | "FORBIDDEN"
  | "SESSION_NOT_ACTIVE"
  | "QUESTION_NOT_FOUND"
  | "INVALID_POSITION"
  | "INVALID_SELECTION_COUNT"
  | "INVALID_CHOICE"
  | "ALREADY_ANSWERED";

export class PracticeServiceError extends Error {
  constructor(
    public readonly code: PracticeErrorCode,
    public readonly details?: { requested: number; available: number },
  ) {
    super(code);
    this.name = "PracticeServiceError";
  }
}

export function selectPracticeQuestions<T>(
  candidates: T[],
  count: number,
  order: "RANDOM" | "SEQUENTIAL",
  random: () => number = Math.random,
) {
  if (candidates.length < count)
    throw new PracticeServiceError("NO_QUESTIONS_AVAILABLE", {
      requested: count,
      available: candidates.length,
    });
  const ordered =
    order === "RANDOM"
      ? fisherYatesShuffle(candidates, random)
      : [...candidates];
  return ordered.slice(0, count);
}

export async function createSession(
  userId: string,
  input: CreatePracticeSessionInput,
) {
  const certification = await db.certification.findFirst({
    where: {
      id: input.certificationId,
      isPublished: true,
      isVisible: true,
    },
    select: { id: true },
  });
  if (!certification) throw new PracticeServiceError("CERTIFICATION_NOT_FOUND");

  if (input.categoryIds.length) {
    const categoryCount = await db.category.count({
      where: {
        id: { in: input.categoryIds },
        certificationId: input.certificationId,
        isPublished: true,
      },
    });
    if (
      categoryCount !== new Set(input.categoryIds).size ||
      categoryCount !== input.categoryIds.length
    )
      throw new PracticeServiceError("INVALID_CATEGORIES");
  }

  const where: Prisma.QuestionWhereInput = {
    certificationId: input.certificationId,
    categoryId: input.categoryIds.length
      ? { in: input.categoryIds }
      : undefined,
    status: "PUBLISHED",
    deletedAt: null,
  };
  if (input.target === "UNANSWERED") where.answers = { none: { userId } };
  if (input.target === "INCORRECT")
    where.answers = { some: { userId, isCorrect: false } };
  if (input.target === "FAVORITE") where.favorites = { some: { userId } };

  const candidates = await db.question.findMany({
    where,
    select: { id: true, choices: { select: { id: true } } },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
  const selected = selectPracticeQuestions(
    candidates,
    input.count,
    input.order,
  );

  const session = await db.$transaction(async (tx) =>
    tx.practiceSession.create({
      data: {
        userId,
        certificationId: input.certificationId,
        target: input.target,
        order: input.order,
        requestedCount: input.count,
        initialQuestionCount: input.count,
        categoryFilters: input.categoryIds.length
          ? { create: input.categoryIds.map((categoryId) => ({ categoryId })) }
          : undefined,
        questions: {
          create: selected.map(({ id: questionId, choices }, position) => ({
            questionId,
            position: position + 1,
            choiceOrder: createChoiceOrder(choices),
          })),
        },
      },
      select: { id: true, _count: { select: { questions: true } } },
    }),
  );
  return {
    sessionId: session.id,
    questionCount: session._count.questions,
    firstQuestionUrl: `/practice/session/${session.id}`,
  };
}

export async function createReviewSession(
  userId: string,
  input: Omit<CreateReviewSessionInput, "masteryMode"> & {
    masteryMode?: boolean;
  },
) {
  const requestedIds = [...new Set(input.questionIds)];
  const userCondition =
    input.target === "INCORRECT"
      ? { answers: { some: { userId, isCorrect: false } } }
      : input.target === "FAVORITE"
        ? { favorites: { some: { userId } } }
        : {
            mockExamQuestions: {
              some: {
                mockExamSessionId: input.mockExamSessionId,
                mockExamSession: {
                  userId,
                  status: { not: "IN_PROGRESS" as const },
                },
                answer: { isCorrect: false },
              },
            },
          };
  const eligible = await db.question.findMany({
    where: {
      id: { in: requestedIds },
      certificationId: input.certificationId,
      status: "PUBLISHED",
      deletedAt: null,
      certification: { isPublished: true },
      ...userCondition,
    },
    select: { id: true, choices: { select: { id: true } } },
  });
  const eligibleById = new Map(
    eligible.map((question) => [question.id, question]),
  );
  const selected = requestedIds.flatMap((id) => {
    const question = eligibleById.get(id);
    return question ? [question] : [];
  });
  if (!selected.length)
    throw new PracticeServiceError("NO_QUESTIONS_AVAILABLE");
  const session = await db.practiceSession.create({
    data: {
      userId,
      certificationId: input.certificationId,
      target: input.target,
      order: "SEQUENTIAL",
      requestedCount: selected.length,
      mode: input.masteryMode ? "MASTER_UNTIL_CORRECT" : "STANDARD",
      masteryGroupId: input.masteryMode ? randomUUID() : null,
      initialQuestionCount: selected.length,
      questions: {
        create: selected.map(({ id: questionId, choices }, index) => ({
          questionId,
          position: index + 1,
          choiceOrder: createChoiceOrder(choices),
        })),
      },
    },
    select: { id: true, _count: { select: { questions: true } } },
  });
  return {
    sessionId: session.id,
    questionCount: session._count.questions,
    firstQuestionUrl: `/practice/session/${session.id}`,
  };
}

export async function getSessionQuestion(
  userId: string,
  sessionId: string,
  position = 1,
) {
  const item = await db.practiceSessionQuestion.findFirst({
    where: {
      practiceSessionId: sessionId,
      position,
      practiceSession: { userId, status: "IN_PROGRESS" },
    },
    select: {
      id: true,
      position: true,
      choiceOrder: true,
      practiceSession: {
        select: {
          id: true,
          _count: { select: { questions: true } },
          mode: true,
          currentRound: true,
          initialQuestionCount: true,
          totalAnswerCount: true,
          masteryGroupId: true,
          certificationId: true,
          target: true,
          certification: { select: { name: true } },
        },
      },
      question: {
        select: {
          id: true,
          questionText: true,
          questionType: true,
          correctChoiceCount: true,
          category: { select: { name: true } },
          favorites: {
            where: { userId },
            select: { userId: true },
          },
          choices: {
            orderBy: { sortOrder: "asc" },
            select: { id: true, choiceText: true, sortOrder: true },
          },
        },
      },
    },
  });
  if (!item) return null;
  return {
    ...item,
    question: {
      ...item.question,
      choices: applyChoiceOrder(item.question.choices, item.choiceOrder),
    },
  };
}

export async function getCurrentSessionQuestion(
  userId: string,
  sessionId: string,
) {
  const session = await db.practiceSession.findUnique({
    where: { id: sessionId },
    select: { userId: true, status: true, currentIndex: true },
  });
  if (!session) throw new PracticeServiceError("SESSION_NOT_FOUND");
  if (session.userId !== userId) throw new PracticeServiceError("FORBIDDEN");
  if (session.status !== "IN_PROGRESS")
    throw new PracticeServiceError("SESSION_NOT_ACTIVE");
  const item = await getSessionQuestion(
    userId,
    sessionId,
    session.currentIndex + 1,
  );
  if (!item) throw new PracticeServiceError("QUESTION_NOT_FOUND");
  const [practiceHistory, mockHistory] = await Promise.all([
    db.answer.findMany({
      where: { userId, questionId: item.question.id },
      orderBy: { answeredAt: "asc" },
      select: { isCorrect: true, answeredAt: true },
    }),
    db.mockExamAnswer.findMany({
      where: {
        sessionQuestion: {
          questionId: item.question.id,
          mockExamSession: {
            userId,
            status: { in: ["SUBMITTED", "AUTO_SUBMITTED"] },
          },
        },
      },
      orderBy: { updatedAt: "asc" },
      select: { isCorrect: true, updatedAt: true },
    }),
  ]);
  const history = [
    ...practiceHistory.map((row) => ({
      correct: row.isCorrect,
      at: row.answeredAt,
    })),
    ...mockHistory.map((row) => ({
      correct: Boolean(row.isCorrect),
      at: row.updatedAt,
    })),
  ].sort((a, b) => a.at.getTime() - b.at.getTime());
  return {
    ...item,
    masteryState: determineMastery(history.map(({ correct }) => correct)),
  };
}

export async function submitAnswer(
  userId: string,
  sessionId: string,
  input: SubmitAnswerInput,
) {
  try {
    return await db.$transaction(async (tx) => {
      const session = await tx.practiceSession.findUnique({
        where: { id: sessionId },
        select: {
          userId: true,
          status: true,
          currentIndex: true,
          mode: true,
          currentRound: true,
          initialQuestionCount: true,
          totalAnswerCount: true,
          masteryGroupId: true,
          certificationId: true,
          target: true,
          _count: { select: { questions: true } },
        },
      });
      if (!session) throw new PracticeServiceError("SESSION_NOT_FOUND");
      if (session.userId !== userId)
        throw new PracticeServiceError("FORBIDDEN");
      if (session.status !== "IN_PROGRESS")
        throw new PracticeServiceError("SESSION_NOT_ACTIVE");
      const sessionQuestion = await tx.practiceSessionQuestion.findUnique({
        where: { id: input.practiceSessionQuestionId },
        include: {
          answer: { select: { id: true } },
          question: { include: { choices: { orderBy: { sortOrder: "asc" } } } },
        },
      });
      if (!sessionQuestion || sessionQuestion.practiceSessionId !== sessionId)
        throw new PracticeServiceError("QUESTION_NOT_FOUND");
      if (sessionQuestion.answer)
        throw new PracticeServiceError("ALREADY_ANSWERED");
      if (sessionQuestion.position !== session.currentIndex + 1)
        throw new PracticeServiceError("INVALID_POSITION");
      const selectedChoiceIds = [...new Set(input.selectedChoiceIds)];
      if (
        selectedChoiceIds.length !== sessionQuestion.question.correctChoiceCount
      )
        throw new PracticeServiceError("INVALID_SELECTION_COUNT");
      const validChoiceIds = new Set(
        sessionQuestion.question.choices.map(({ id }) => id),
      );
      if (selectedChoiceIds.some((id) => !validChoiceIds.has(id)))
        throw new PracticeServiceError("INVALID_CHOICE");
      const correctChoiceIds = sessionQuestion.question.choices
        .filter(({ isCorrect }) => isCorrect)
        .map(({ id }) => id);
      const isCorrect = isExactMatch(selectedChoiceIds, correctChoiceIds);
      const isLastQuestion =
        sessionQuestion.position === session._count.questions;
      const answer = await tx.answer.create({
        data: {
          userId,
          questionId: sessionQuestion.questionId,
          practiceSessionQuestionId: sessionQuestion.id,
          isCorrect,
          responseTimeMs: input.responseTimeMs,
          selectedChoices: {
            create: selectedChoiceIds.map((choiceId) => ({ choiceId })),
          },
        },
        select: { id: true },
      });
      let nextSessionUrl: string | null = null;
      let completed = isLastQuestion;
      if (isLastQuestion && session.mode === "MASTER_UNTIL_CORRECT") {
        const incorrect = await tx.practiceSessionQuestion.findMany({
          where: {
            practiceSessionId: sessionId,
            answer: { isCorrect: false },
          },
          select: { questionId: true },
        });
        const ids = fisherYatesShuffle(
          nextMasteryRound(
            incorrect.map(({ questionId }) => ({
              questionId,
              isCorrect: false,
            })),
          ),
        );
        if (ids.length) {
          const nextQuestions = await tx.question.findMany({
            where: { id: { in: ids } },
            select: { id: true, choices: { select: { id: true } } },
          });
          const nextById = new Map(
            nextQuestions.map((question) => [question.id, question]),
          );
          const next = await tx.practiceSession.create({
            data: {
              userId,
              certificationId: session.certificationId,
              target: session.target,
              order: "RANDOM",
              requestedCount: ids.length,
              mode: "MASTER_UNTIL_CORRECT",
              masteryGroupId: session.masteryGroupId,
              currentRound: session.currentRound + 1,
              initialQuestionCount: session.initialQuestionCount,
              totalAnswerCount:
                session.totalAnswerCount + session._count.questions,
              questions: {
                create: ids.map((questionId, index) => {
                  const question = nextById.get(questionId);
                  if (!question)
                    throw new PracticeServiceError("QUESTION_NOT_FOUND");
                  return {
                    questionId,
                    position: index + 1,
                    choiceOrder: createChoiceOrder(question.choices),
                  };
                }),
              },
            },
            select: { id: true },
          });
          nextSessionUrl = `/practice/session/${next.id}`;
          completed = false;
        }
      }
      await tx.practiceSession.update({
        where: { id: sessionId },
        data: {
          currentIndex: sessionQuestion.position,
          status: isLastQuestion ? "COMPLETED" : "IN_PROGRESS",
          completedAt: isLastQuestion ? new Date() : undefined,
          totalAnswerCount: { increment: 1 },
          version: { increment: 1 },
        },
      });
      return {
        answerId: answer.id,
        isCorrect,
        correctChoiceIds,
        selectedChoiceIds,
        explanation: sessionQuestion.question.explanation,
        sourceUrl: sessionQuestion.question.sourceUrl,
        choices: sessionQuestion.question.choices.map((choice) => ({
          id: choice.id,
          isCorrect: choice.isCorrect,
          explanation: choice.explanation,
        })),
        isLastQuestion: completed,
        nextSessionUrl,
        currentRound: session.currentRound,
        remainingCount: nextSessionUrl ? 1 : 0,
        nextPosition: isLastQuestion ? null : sessionQuestion.position + 1,
      };
    });
  } catch (error) {
    if (error instanceof PracticeServiceError) throw error;
    if (
      typeof error === "object" &&
      error &&
      "code" in error &&
      error.code === "P2002"
    )
      throw new PracticeServiceError("ALREADY_ANSWERED");
    throw error;
  }
}

export async function getSessionResult(userId: string, sessionId: string) {
  const session = await db.practiceSession.findUnique({
    where: { id: sessionId },
    select: {
      id: true,
      userId: true,
      status: true,
      startedAt: true,
      completedAt: true,
      certification: { select: { id: true, name: true } },
      questions: {
        orderBy: { position: "asc" },
        select: {
          position: true,
          question: {
            select: {
              id: true,
              questionText: true,
              category: { select: { id: true, name: true } },
            },
          },
          answer: { select: { isCorrect: true } },
        },
      },
    },
  });
  if (!session) throw new PracticeServiceError("SESSION_NOT_FOUND");
  if (session.userId !== userId) throw new PracticeServiceError("FORBIDDEN");
  if (session.status !== "COMPLETED")
    throw new PracticeServiceError("SESSION_NOT_ACTIVE");
  const correctCount = session.questions.filter(
    ({ answer }) => answer?.isCorrect,
  ).length;
  const categories = new Map<
    string,
    { name: string; total: number; correct: number }
  >();
  for (const item of session.questions) {
    const category = categories.get(item.question.category.id) ?? {
      name: item.question.category.name,
      total: 0,
      correct: 0,
    };
    category.total += 1;
    if (item.answer?.isCorrect) category.correct += 1;
    categories.set(item.question.category.id, category);
  }
  return {
    ...session,
    total: session.questions.length,
    correctCount,
    accuracy: session.questions.length
      ? Math.round((correctCount / session.questions.length) * 100)
      : 0,
    categories: [...categories.values()],
    incorrectQuestions: session.questions
      .filter(({ answer }) => !answer?.isCorrect)
      .map(({ position, question }) => ({
        position,
        id: question.id,
        text: question.questionText,
        categoryName: question.category.name,
      })),
  };
}
