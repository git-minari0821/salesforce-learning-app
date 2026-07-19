import "dotenv/config";
import { db } from "../src/lib/db";
import {
  addFavorite,
  listFavorites,
  removeFavorite,
} from "../src/services/favorite-service";
import {
  createReviewSession,
  createSession,
  PracticeServiceError,
} from "../src/services/practice-service";
import { listIncorrectQuestions } from "../src/services/review-service";

async function expectNoQuestions(action: () => Promise<unknown>) {
  try {
    await action();
    throw new Error("Expected NO_QUESTIONS_AVAILABLE");
  } catch (error) {
    if (
      !(error instanceof PracticeServiceError) ||
      error.code !== "NO_QUESTIONS_AVAILABLE"
    )
      throw error;
  }
}

async function sessionQuestionIds(sessionId: string) {
  return (
    await db.practiceSessionQuestion.findMany({
      where: { practiceSessionId: sessionId },
      orderBy: { position: "asc" },
      select: {
        questionId: true,
        question: { select: { status: true, deletedAt: true } },
      },
    })
  ).map((item) => {
    if (item.question.status !== "PUBLISHED" || item.question.deletedAt)
      throw new Error("Session contains unavailable question");
    return item.questionId;
  });
}

async function main() {
  const emails = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
  const user = await db.user.findFirst({
    where: { email: { in: emails, mode: "insensitive" } },
    select: { id: true },
  });
  const outsider = await db.user.findUnique({
    where: { email: "phase3-owner-check@example.invalid" },
    select: { id: true },
  });
  const certification = await db.certification.findFirst({
    where: { isPublished: true },
    select: {
      id: true,
      questions: {
        where: { status: "PUBLISHED", deletedAt: null },
        orderBy: { createdAt: "asc" },
        select: { id: true },
      },
    },
  });
  if (
    !user ||
    !outsider ||
    !certification ||
    certification.questions.length < 3
  )
    throw new Error("Verification data is missing");
  const [first, second, idempotencyQuestion] = certification.questions;

  await addFavorite(user.id, first.id);
  await addFavorite(user.id, first.id);
  const duplicateCount = await db.favoriteQuestion.count({
    where: { userId: user.id, questionId: first.id },
  });
  if (duplicateCount !== 1) throw new Error("Favorite was duplicated");
  await addFavorite(user.id, second.id);
  await addFavorite(user.id, idempotencyQuestion.id);
  await removeFavorite(user.id, idempotencyQuestion.id);
  await removeFavorite(user.id, idempotencyQuestion.id);
  if (
    await db.favoriteQuestion.count({
      where: { userId: user.id, questionId: idempotencyQuestion.id },
    })
  )
    throw new Error("Favorite removal was not idempotent");
  console.log("FAVORITE_DUPLICATE=BLOCKED");
  console.log("FAVORITE_DELETE=IDEMPOTENT");

  const userFavorites = await listFavorites(user.id);
  const outsiderFavorites = await listFavorites(outsider.id);
  if (
    !userFavorites.some(({ question }) => question.id === first.id) ||
    outsiderFavorites.some(({ question }) => question.id === first.id)
  )
    throw new Error("Favorite owner isolation failed");
  console.log("FAVORITE_OWNER_ISOLATION=true");

  const unansweredExpected = await db.question.findMany({
    where: {
      certificationId: certification.id,
      status: "PUBLISHED",
      deletedAt: null,
      answers: { none: { userId: outsider.id } },
    },
    select: { id: true },
  });
  const unanswered = await createSession(outsider.id, {
    certificationId: certification.id,
    categoryIds: [],
    target: "UNANSWERED",
    order: "SEQUENTIAL",
    count: 100,
  });
  const unansweredIds = await sessionQuestionIds(unanswered.sessionId);
  if (new Set(unansweredIds).size !== unansweredExpected.length)
    throw new Error("UNANSWERED extraction failed");
  console.log(`UNANSWERED count=${unansweredIds.length}`);

  const incorrectExpected = await db.question.findMany({
    where: {
      certificationId: certification.id,
      status: "PUBLISHED",
      deletedAt: null,
      answers: { some: { userId: user.id, isCorrect: false } },
    },
    select: { id: true },
  });
  const incorrect = await createSession(user.id, {
    certificationId: certification.id,
    categoryIds: [],
    target: "INCORRECT",
    order: "SEQUENTIAL",
    count: 100,
  });
  const incorrectIds = await sessionQuestionIds(incorrect.sessionId);
  if (new Set(incorrectIds).size !== incorrectExpected.length)
    throw new Error("INCORRECT extraction failed");
  const outsiderIncorrect = await listIncorrectQuestions(outsider.id);
  if (outsiderIncorrect.length)
    throw new Error("Incorrect history owner isolation failed");
  console.log(`INCORRECT_EVER count=${incorrectIds.length}`);
  console.log("INCORRECT_OWNER_ISOLATION=true");

  const favoriteSession = await createSession(user.id, {
    certificationId: certification.id,
    categoryIds: [],
    target: "FAVORITE",
    order: "SEQUENTIAL",
    count: 100,
  });
  const favoriteIds = await sessionQuestionIds(favoriteSession.sessionId);
  if (!favoriteIds.includes(first.id) || !favoriteIds.includes(second.id))
    throw new Error("FAVORITE extraction failed");
  await expectNoQuestions(() =>
    createSession(outsider.id, {
      certificationId: certification.id,
      categoryIds: [],
      target: "FAVORITE",
      order: "SEQUENTIAL",
      count: 10,
    }),
  );
  console.log(`FAVORITE_TARGET count=${favoriteIds.length}`);
  console.log("NO_QUESTIONS_AVAILABLE=true");

  const review = await createReviewSession(user.id, {
    certificationId: certification.id,
    questionIds: [second.id, first.id],
    target: "FAVORITE",
  });
  const orderedIds = await sessionQuestionIds(review.sessionId);
  if (orderedIds.join(",") !== [second.id, first.id].join(","))
    throw new Error("Review order was not stored");
  console.log("REVIEW_ORDER_STORED=true");
}

main().finally(() => db.$disconnect());
