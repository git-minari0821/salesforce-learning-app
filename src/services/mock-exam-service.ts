import { db } from "@/lib/db";
import { fisherYatesShuffle } from "@/lib/shuffle";
import { applyChoiceOrder, createChoiceOrder } from "@/lib/choice-order";
import type { SaveMockExamAnswerInput } from "@/schemas/mock-exam";

export class MockExamError extends Error {
  constructor(
    public readonly code: string,
    public readonly details?: Record<string, number>,
  ) {
    super(code);
    this.name = "MockExamError";
  }
}

type Candidate = { id: string; weight: number };
type CandidateCategory = {
  id: string;
  weight: number | null;
  questions: Candidate[];
};

export function allocateCategoryCounts(
  categories: Pick<CandidateCategory, "id" | "weight">[],
  count: number,
) {
  if (!categories.length || count <= 0) return new Map<string, number>();
  const positiveTotal = categories.reduce(
    (sum, category) => sum + Math.max(0, category.weight ?? 0),
    0,
  );
  const normalized = categories.map((category) => ({
    id: category.id,
    weight:
      positiveTotal > 0
        ? Math.max(0, category.weight ?? 0) / positiveTotal
        : 1 / categories.length,
  }));
  const rows = normalized.map((category) => {
    const exact = category.weight * count;
    return { id: category.id, value: Math.floor(exact), remainder: exact % 1 };
  });
  let remaining = count - rows.reduce((sum, row) => sum + row.value, 0);
  for (const row of [...rows].sort((a, b) => b.remainder - a.remainder)) {
    if (remaining-- <= 0) break;
    row.value += 1;
  }
  return new Map(rows.map((row) => [row.id, row.value]));
}

function weightedPick(
  candidates: Candidate[],
  count: number,
  random: () => number,
) {
  const pool = [...candidates];
  const selected: Candidate[] = [];
  while (pool.length && selected.length < count) {
    const total = pool.reduce((sum, item) => sum + Math.max(1, item.weight), 0);
    let cursor = random() * total;
    let index = 0;
    for (; index < pool.length - 1; index += 1) {
      cursor -= Math.max(1, pool[index].weight);
      if (cursor < 0) break;
    }
    selected.push(pool.splice(index, 1)[0]);
  }
  return selected;
}

export function selectMockExamQuestions(
  categories: CandidateCategory[],
  count: number,
  random: () => number = Math.random,
) {
  const available = categories.flatMap((category) => category.questions);
  if (available.length < count)
    throw new MockExamError("INSUFFICIENT_QUESTIONS", {
      required: count,
      available: available.length,
    });
  const allocation = allocateCategoryCounts(categories, count);
  const selected: Candidate[] = [];
  const selectedIds = new Set<string>();
  for (const category of categories) {
    const picks = weightedPick(
      category.questions,
      allocation.get(category.id) ?? 0,
      random,
    );
    for (const pick of picks) {
      if (!selectedIds.has(pick.id)) {
        selectedIds.add(pick.id);
        selected.push(pick);
      }
    }
  }
  if (selected.length < count) {
    const fallback = weightedPick(
      available.filter((question) => !selectedIds.has(question.id)),
      count - selected.length,
      random,
    );
    selected.push(...fallback);
  }
  return fisherYatesShuffle(
    selected.map((question) => question.id),
    random,
  );
}

export function scoreMockExam(
  questions: {
    correctChoiceIds: string[];
    selectedChoiceIds: string[];
  }[],
) {
  let correctCount = 0;
  let unansweredCount = 0;
  const results = questions.map((question) => {
    const selected = new Set(question.selectedChoiceIds);
    const correct = new Set(question.correctChoiceIds);
    if (!selected.size) unansweredCount += 1;
    const isCorrect =
      selected.size === correct.size &&
      [...selected].every((choiceId) => correct.has(choiceId));
    if (isCorrect) correctCount += 1;
    return isCorrect;
  });
  const score = questions.length
    ? Math.round((correctCount / questions.length) * 10000) / 100
    : 0;
  return { correctCount, unansweredCount, score, results };
}

const eligibleQuestionWhere = {
  status: "PUBLISHED" as const,
  deletedAt: null,
  verifiedAt: { not: null },
  isMockExamEligible: true,
  category: { isPublished: true },
};

export async function listMockExamCatalog() {
  const certifications = await db.certification.findMany({
    where: { isPublished: true, isVisible: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: {
      categories: {
        where: { isPublished: true },
        orderBy: { sortOrder: "asc" },
        select: { id: true, name: true, examWeightPercent: true },
      },
      _count: { select: { questions: { where: eligibleQuestionWhere } } },
    },
  });
  return certifications.map((certification) => {
    const configured =
      certification.mockExamEnabled &&
      certification.examDurationMinutes !== null &&
      certification.examQuestionCount !== null &&
      certification.passingScorePercent !== null;
    const enough =
      certification.examQuestionCount !== null &&
      certification._count.questions >= certification.examQuestionCount;
    return {
      ...certification,
      availableQuestionCount: certification._count.questions,
      canStart: configured && enough,
      unavailableCode: !configured
        ? "MOCK_EXAM_CONFIG_INCOMPLETE"
        : !enough
          ? "INSUFFICIENT_QUESTIONS"
          : null,
    };
  });
}

export async function listMockExamHistory(userId: string) {
  const sessions = await db.mockExamSession.findMany({
    where: { userId, status: { in: ["SUBMITTED", "AUTO_SUBMITTED"] } },
    orderBy: { submittedAt: "desc" },
    take: 25,
    select: {
      id: true,
      certificationId: true,
      certification: { select: { name: true } },
      mode: true,
      score: true,
      passingScorePercent: true,
      questionCount: true,
      unansweredCount: true,
      elapsedSeconds: true,
      submittedAt: true,
    },
  });
  const previous = new Map<string, number>();
  return [...sessions]
    .reverse()
    .map((session) => {
      const score = session.score ?? 0;
      const prior = previous.get(session.certificationId);
      previous.set(session.certificationId, score);
      return {
        ...session,
        score,
        delta:
          prior === undefined ? null : Math.round((score - prior) * 100) / 100,
      };
    })
    .reverse();
}

export async function createMockExamSession(
  userId: string,
  certificationId: string,
  mode:
    | "FULL"
    | "QUICK"
    | "WEAK_CATEGORY"
    | "UNANSWERED"
    | "LAST_INCORRECT" = "FULL",
) {
  const certification = await db.certification.findFirst({
    where: { id: certificationId, isPublished: true, isVisible: true },
    include: {
      categories: {
        where: { isPublished: true },
        orderBy: { sortOrder: "asc" },
        include: {
          questions: {
            where: eligibleQuestionWhere,
            select: { id: true, mockExamWeight: true },
          },
        },
      },
    },
  });
  if (!certification) throw new MockExamError("NOT_FOUND");
  if (!certification.mockExamEnabled)
    throw new MockExamError("MOCK_EXAM_DISABLED");
  const { examQuestionCount, examDurationMinutes, passingScorePercent } =
    certification;
  if (
    examQuestionCount === null ||
    examDurationMinutes === null ||
    passingScorePercent === null
  )
    throw new MockExamError("MOCK_EXAM_CONFIG_INCOMPLETE");
  const questionCount =
    mode === "QUICK" ? Math.min(20, examQuestionCount) : examQuestionCount;
  const durationMinutes =
    mode === "QUICK"
      ? Math.max(
          1,
          Math.ceil((examDurationMinutes * questionCount) / examQuestionCount),
        )
      : examDurationMinutes;
  const [practiceAnswers, lastMock] = await Promise.all([
    db.answer.findMany({
      where: { userId, question: { certificationId } },
      select: {
        questionId: true,
        isCorrect: true,
        question: { select: { categoryId: true } },
      },
    }),
    db.mockExamSession.findFirst({
      where: {
        userId,
        certificationId,
        status: { in: ["SUBMITTED", "AUTO_SUBMITTED"] },
      },
      orderBy: { submittedAt: "desc" },
      select: {
        questions: {
          where: { answer: { isCorrect: false } },
          select: {
            questionId: true,
            question: { select: { categoryId: true } },
          },
        },
      },
    }),
  ]);
  const answeredIds = new Set(
    practiceAnswers.map(({ questionId }) => questionId),
  );
  const incorrectIds = new Set(
    lastMock?.questions.map(({ questionId }) => questionId) ?? [],
  );
  const categoryRows = new Map<string, { total: number; correct: number }>();
  for (const answer of practiceAnswers) {
    const row = categoryRows.get(answer.question.categoryId) ?? {
      total: 0,
      correct: 0,
    };
    row.total += 1;
    if (answer.isCorrect) row.correct += 1;
    categoryRows.set(answer.question.categoryId, row);
  }
  const weakCategoryIds = new Set(
    [...categoryRows.entries()]
      .filter(([, row]) => row.total >= 5 && row.correct / row.total < 0.7)
      .map(([id]) => id),
  );
  const questionIds = selectMockExamQuestions(
    certification.categories.map((category) => ({
      id: category.id,
      weight: category.examWeightPercent,
      questions: category.questions.map((question) => ({
        id: question.id,
        weight:
          question.mockExamWeight *
          (mode === "UNANSWERED" && !answeredIds.has(question.id)
            ? 20
            : mode === "LAST_INCORRECT" && incorrectIds.has(question.id)
              ? 30
              : mode === "WEAK_CATEGORY" && weakCategoryIds.has(category.id)
                ? 20
                : 1),
      })),
    })),
    questionCount,
  );
  const startedAt = new Date();
  const expiresAt = new Date(startedAt.getTime() + durationMinutes * 60_000);
  const choiceRows = await db.question.findMany({
    where: { id: { in: questionIds } },
    select: { id: true, choices: { select: { id: true } } },
  });
  const choicesByQuestion = new Map(
    choiceRows.map((question) => [question.id, question.choices]),
  );
  return db.mockExamSession.create({
    data: {
      userId,
      certificationId,
      mode,
      startedAt,
      expiresAt,
      questionCount,
      durationMinutes,
      passingScorePercent,
      questions: {
        create: questionIds.map((questionId, index) => ({
          questionId,
          position: index + 1,
          choiceOrder: createChoiceOrder(
            choicesByQuestion.get(questionId) ?? [],
          ),
        })),
      },
    },
    select: { id: true, expiresAt: true, version: true },
  });
}

export async function saveMockExamAnswer(
  userId: string,
  sessionId: string,
  input: SaveMockExamAnswerInput,
) {
  return db.$transaction(async (tx) => {
    const session = await tx.mockExamSession.findFirst({
      where: { id: sessionId, userId },
      select: { id: true, status: true, expiresAt: true, version: true },
    });
    if (!session) throw new MockExamError("NOT_FOUND");
    if (session.status !== "IN_PROGRESS")
      throw new MockExamError("ALREADY_SUBMITTED");
    if (session.expiresAt.getTime() <= Date.now())
      throw new MockExamError("EXAM_EXPIRED");
    if (session.version !== input.version)
      throw new MockExamError("VERSION_CONFLICT");
    const sessionQuestion = await tx.mockExamSessionQuestion.findFirst({
      where: { id: input.sessionQuestionId, mockExamSessionId: session.id },
      include: {
        question: {
          select: {
            questionType: true,
            correctChoiceCount: true,
            choices: { select: { id: true } },
          },
        },
      },
    });
    if (!sessionQuestion) throw new MockExamError("NOT_FOUND");
    const selectedIds = [...new Set(input.selectedChoiceIds)];
    const validIds = new Set(
      sessionQuestion.question.choices.map((choice) => choice.id),
    );
    const maximum =
      sessionQuestion.question.questionType === "SINGLE"
        ? 1
        : sessionQuestion.question.correctChoiceCount;
    if (
      selectedIds.length !== input.selectedChoiceIds.length ||
      selectedIds.length > maximum ||
      selectedIds.some((choiceId) => !validIds.has(choiceId))
    )
      throw new MockExamError("INVALID_CHOICES");
    const answer = await tx.mockExamAnswer.upsert({
      where: { mockExamSessionQuestionId: sessionQuestion.id },
      update: { savedAt: new Date(), isCorrect: null },
      create: { mockExamSessionQuestionId: sessionQuestion.id },
      select: { id: true },
    });
    await tx.mockExamAnswerSelectedChoice.deleteMany({
      where: { mockExamAnswerId: answer.id },
    });
    if (selectedIds.length)
      await tx.mockExamAnswerSelectedChoice.createMany({
        data: selectedIds.map((choiceId) => ({
          mockExamAnswerId: answer.id,
          choiceId,
        })),
      });
    await tx.mockExamSessionQuestion.update({
      where: { id: sessionQuestion.id },
      data: { isMarked: input.isMarked },
    });
    const updated = await tx.mockExamSession.updateMany({
      where: { id: session.id, version: input.version, status: "IN_PROGRESS" },
      data: { version: { increment: 1 } },
    });
    if (!updated.count) throw new MockExamError("VERSION_CONFLICT");
    return { version: input.version + 1, savedAt: new Date() };
  });
}

async function submitInternal(
  userId: string,
  sessionId: string,
  requestedVersion?: number,
  forceAuto = false,
) {
  return db.$transaction(
    async (tx) => {
      const session = await tx.mockExamSession.findFirst({
        where: { id: sessionId, userId },
        include: {
          questions: {
            orderBy: { position: "asc" },
            include: {
              question: {
                select: {
                  choices: { select: { id: true, isCorrect: true } },
                },
              },
              answer: {
                include: { selectedChoices: { select: { choiceId: true } } },
              },
            },
          },
        },
      });
      if (!session) throw new MockExamError("NOT_FOUND");
      if (session.status !== "IN_PROGRESS")
        throw new MockExamError("ALREADY_SUBMITTED");
      if (
        requestedVersion !== undefined &&
        session.version !== requestedVersion
      )
        throw new MockExamError("VERSION_CONFLICT");
      const now = new Date();
      const expired = session.expiresAt.getTime() <= now.getTime();
      const scored = scoreMockExam(
        session.questions.map((item) => ({
          correctChoiceIds: item.question.choices
            .filter((choice) => choice.isCorrect)
            .map((choice) => choice.id),
          selectedChoiceIds:
            item.answer?.selectedChoices.map((choice) => choice.choiceId) ?? [],
        })),
      );
      for (const [index, item] of session.questions.entries()) {
        if (item.answer)
          await tx.mockExamAnswer.update({
            where: { id: item.answer.id },
            data: { isCorrect: scored.results[index] },
          });
      }
      const elapsedSeconds = Math.max(
        0,
        Math.min(
          session.durationMinutes * 60,
          Math.floor((now.getTime() - session.startedAt.getTime()) / 1000),
        ),
      );
      const status = expired || forceAuto ? "AUTO_SUBMITTED" : "SUBMITTED";
      const updated = await tx.mockExamSession.updateMany({
        where: {
          id: session.id,
          status: "IN_PROGRESS",
          version: session.version,
        },
        data: {
          status,
          submittedAt: now,
          score: scored.score,
          correctCount: scored.correctCount,
          unansweredCount: scored.unansweredCount,
          elapsedSeconds,
          version: { increment: 1 },
        },
      });
      if (!updated.count) throw new MockExamError("VERSION_CONFLICT");
      return {
        status,
        score: scored.score,
        correctCount: scored.correctCount,
        unansweredCount: scored.unansweredCount,
        passed: scored.score >= session.passingScorePercent,
      };
    },
    { isolationLevel: "Serializable" },
  );
}

export function submitMockExam(
  userId: string,
  sessionId: string,
  version: number,
) {
  return submitInternal(userId, sessionId, version);
}

export async function getMockExamState(userId: string, sessionId: string) {
  let session = await db.mockExamSession.findFirst({
    where: { id: sessionId, userId },
    include: {
      certification: { select: { name: true } },
      questions: {
        orderBy: { position: "asc" },
        include: {
          answer: {
            include: { selectedChoices: { select: { choiceId: true } } },
          },
          question: {
            select: {
              id: true,
              questionText: true,
              questionType: true,
              correctChoiceCount: true,
              choices: {
                orderBy: { sortOrder: "asc" },
                select: { id: true, choiceText: true, sortOrder: true },
              },
            },
          },
        },
      },
    },
  });
  if (!session) throw new MockExamError("NOT_FOUND");
  if (
    session.status === "IN_PROGRESS" &&
    session.expiresAt.getTime() <= Date.now()
  ) {
    await submitInternal(userId, sessionId, undefined, true).catch((error) => {
      if (!(
        error instanceof MockExamError && error.code === "ALREADY_SUBMITTED"
      ))
        throw error;
    });
    session = await db.mockExamSession.findFirstOrThrow({
      where: { id: sessionId, userId },
      include: {
        certification: { select: { name: true } },
        questions: {
          orderBy: { position: "asc" },
          include: {
            answer: {
              include: { selectedChoices: { select: { choiceId: true } } },
            },
            question: {
              select: {
                id: true,
                questionText: true,
                questionType: true,
                correctChoiceCount: true,
                choices: {
                  orderBy: { sortOrder: "asc" },
                  select: { id: true, choiceText: true, sortOrder: true },
                },
              },
            },
          },
        },
      },
    });
  }
  return {
    id: session.id,
    certificationName: session.certification.name,
    status: session.status,
    mode: session.mode,
    startedAt: session.startedAt,
    expiresAt: session.expiresAt,
    serverNow: new Date(),
    questionCount: session.questionCount,
    passingScorePercent: session.passingScorePercent,
    version: session.version,
    questions: session.questions.map((item) => ({
      sessionQuestionId: item.id,
      position: item.position,
      isMarked: item.isMarked,
      answered: Boolean(item.answer?.selectedChoices.length),
      selectedChoiceIds:
        item.answer?.selectedChoices.map((choice) => choice.choiceId) ?? [],
      question: {
        ...item.question,
        choices: applyChoiceOrder(item.question.choices, item.choiceOrder),
      },
    })),
  };
}

export async function getMockExamResult(userId: string, sessionId: string) {
  const session = await db.mockExamSession.findFirst({
    where: { id: sessionId, userId, status: { not: "IN_PROGRESS" } },
    include: {
      certification: { select: { id: true, name: true } },
      questions: {
        orderBy: { position: "asc" },
        include: {
          answer: {
            include: { selectedChoices: { select: { choiceId: true } } },
          },
          question: {
            include: {
              category: { select: { id: true, name: true } },
              choices: { orderBy: { sortOrder: "asc" } },
            },
          },
        },
      },
    },
  });
  if (!session) throw new MockExamError("NOT_FOUND");
  const categoryMap = new Map<
    string,
    { id: string; name: string; answers: number; correct: number }
  >();
  for (const item of session.questions) {
    const category = item.question.category;
    const row = categoryMap.get(category.id) ?? {
      id: category.id,
      name: category.name,
      answers: 0,
      correct: 0,
    };
    row.answers += 1;
    if (item.answer?.isCorrect) row.correct += 1;
    categoryMap.set(category.id, row);
  }
  const categories = [...categoryMap.values()].map((category) => ({
    ...category,
    accuracy: Math.round((category.correct / category.answers) * 10000) / 100,
  }));
  return {
    id: session.id,
    status: session.status,
    certification: session.certification,
    score: session.score ?? 0,
    passed: (session.score ?? 0) >= session.passingScorePercent,
    passingScorePercent: session.passingScorePercent,
    questionCount: session.questionCount,
    correctCount: session.correctCount ?? 0,
    unansweredCount: session.unansweredCount ?? session.questionCount,
    elapsedSeconds: session.elapsedSeconds ?? 0,
    categories,
    weakCategories: categories
      .filter((category) => category.answers >= 5 && category.accuracy < 70)
      .sort((a, b) => a.accuracy - b.accuracy)
      .slice(0, 3),
    questions: session.questions.map((item) => ({
      position: item.position,
      isMarked: item.isMarked,
      isCorrect: item.answer?.isCorrect ?? false,
      selectedChoiceIds:
        item.answer?.selectedChoices.map((choice) => choice.choiceId) ?? [],
      question: {
        id: item.question.id,
        questionText: item.question.questionText,
        questionType: item.question.questionType,
        correctChoiceCount: item.question.correctChoiceCount,
        explanation: item.question.explanation,
        category: item.question.category,
        choices: applyChoiceOrder(item.question.choices, item.choiceOrder).map(
          (choice) => ({
            id: choice.id,
            choiceText: choice.choiceText,
            isCorrect: choice.isCorrect,
            explanation: choice.explanation,
            sortOrder: choice.sortOrder,
          }),
        ),
      },
    })),
  };
}
