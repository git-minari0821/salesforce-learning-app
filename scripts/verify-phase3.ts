import "dotenv/config";
import { db } from "../src/lib/db";
import {
  createSession,
  getCurrentSessionQuestion,
  getSessionResult,
  PracticeServiceError,
  submitAnswer,
} from "../src/services/practice-service";

async function expectCode(action: () => Promise<unknown>, code: string) {
  try {
    await action();
    throw new Error(`Expected ${code}`);
  } catch (error) {
    if (!(error instanceof PracticeServiceError) || error.code !== code)
      throw error;
  }
}

async function main() {
  const emails = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
  const user = await db.user.findFirst({
    where: { email: { in: emails, mode: "insensitive" }, role: "ADMIN" },
    select: { id: true },
  });
  const certification = await db.certification.findFirst({
    where: { isPublished: true },
    select: { id: true },
  });
  if (!user || !certification) throw new Error("Phase 1 data is missing");

  const created = await createSession(user.id, {
    certificationId: certification.id,
    categoryIds: [],
    target: "ALL",
    order: "SEQUENTIAL",
    count: 10,
  });
  const first = await getCurrentSessionQuestion(user.id, created.sessionId);
  const beforeAnswer = JSON.stringify(first);
  for (const forbiddenKey of ['"isCorrect"', '"explanation"', '"sourceUrl"'])
    if (beforeAnswer.includes(forbiddenKey))
      throw new Error(`Pre-answer data contains ${forbiddenKey}`);
  console.log("PRE_ANSWER_DATA_SAFE=true");

  const outsider = await db.user.upsert({
    where: { email: "phase3-owner-check@example.invalid" },
    update: {},
    create: {
      email: "phase3-owner-check@example.invalid",
      name: "Phase 3 owner check",
    },
    select: { id: true },
  });
  await expectCode(
    () => getCurrentSessionQuestion(outsider.id, created.sessionId),
    "FORBIDDEN",
  );
  console.log("OWNER_CHECK=FORBIDDEN");

  const validationSession = await createSession(user.id, {
    certificationId: certification.id,
    categoryIds: [],
    target: "ALL",
    order: "SEQUENTIAL",
    count: 5,
  });
  const validationQuestion = await getCurrentSessionQuestion(
    user.id,
    validationSession.sessionId,
  );
  await expectCode(
    () =>
      submitAnswer(user.id, validationSession.sessionId, {
        practiceSessionQuestionId: validationQuestion.id,
        selectedChoiceIds: validationQuestion.question.choices
          .slice(0, 2)
          .map(({ id }) => id),
      }),
    "INVALID_SELECTION_COUNT",
  );
  const foreignChoice = await db.choice.findFirst({
    where: { questionId: { not: validationQuestion.question.id } },
    select: { id: true },
  });
  if (!foreignChoice) throw new Error("Foreign choice was not found");
  await expectCode(
    () =>
      submitAnswer(user.id, validationSession.sessionId, {
        practiceSessionQuestionId: validationQuestion.id,
        selectedChoiceIds: [foreignChoice.id],
      }),
    "INVALID_CHOICE",
  );
  console.log("SELECTION_LIMIT=ENFORCED");
  console.log("FOREIGN_CHOICE=BLOCKED");

  for (let position = 1; position <= created.questionCount; position += 1) {
    const item = await getCurrentSessionQuestion(user.id, created.sessionId);
    const serverChoices = await db.choice.findMany({
      where: { questionId: item.question.id },
      select: { id: true, isCorrect: true },
    });
    const correctIds = serverChoices
      .filter(({ isCorrect }) => isCorrect)
      .map(({ id }) => id);
    const wrongId = serverChoices.find(({ isCorrect }) => !isCorrect)?.id;
    const selectedChoiceIds =
      position === 1 && wrongId ? [wrongId] : correctIds;
    const answer = await submitAnswer(user.id, created.sessionId, {
      practiceSessionQuestionId: item.id,
      selectedChoiceIds,
    });
    if (position === 1 && answer.isCorrect)
      throw new Error("Wrong answer was marked correct");
    if (position > 1 && !answer.isCorrect)
      throw new Error("Correct answer was marked wrong");
    if (position === 1) {
      await expectCode(
        () =>
          submitAnswer(user.id, created.sessionId, {
            practiceSessionQuestionId: item.id,
            selectedChoiceIds,
          }),
        "ALREADY_ANSWERED",
      );
      console.log("DOUBLE_ANSWER=BLOCKED");
    }
  }

  const stored = await db.practiceSession.findUnique({
    where: { id: created.sessionId },
    select: {
      status: true,
      currentIndex: true,
      completedAt: true,
      questions: {
        select: {
          answer: {
            select: { selectedChoices: { select: { choiceId: true } } },
          },
        },
      },
    },
  });
  if (
    stored?.status !== "COMPLETED" ||
    stored.currentIndex !== 10 ||
    !stored.completedAt
  )
    throw new Error("Session was not completed");
  if (
    stored.questions.some(
      ({ answer }) => !answer || answer.selectedChoices.length !== 1,
    )
  )
    throw new Error("Answer choices were not stored");
  console.log("ANSWER_HISTORY_STORED=10");
  console.log("SESSION_COMPLETED=true");

  const result = await getSessionResult(user.id, created.sessionId);
  if (
    result.total !== 10 ||
    result.correctCount !== 9 ||
    result.incorrectQuestions.length !== 1
  )
    throw new Error("Result aggregation is incorrect");
  console.log("RESULT total=10 correct=9 incorrect=1");
  const visual = await createSession(user.id, {
    certificationId: certification.id,
    categoryIds: [],
    target: "ALL",
    order: "SEQUENTIAL",
    count: 5,
  });
  console.log(`VISUAL_SESSION_PATH=${visual.firstQuestionUrl}`);
}

main().finally(() => db.$disconnect());
