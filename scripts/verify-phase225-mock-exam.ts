import "dotenv/config";

import { db } from "../src/lib/db";
import {
  createMockExamSession,
  getMockExamResult,
  getMockExamState,
  listMockExamCatalog,
  MockExamError,
  saveMockExamAnswer,
  submitMockExam,
} from "../src/services/mock-exam-service";

const ADMIN_SLUG = "salesforce-certified-administrator";

function expect(condition: unknown, code: string): asserts condition {
  if (!condition) throw new Error(code);
}

async function expectMockError(
  operation: () => Promise<unknown>,
  expectedCode: string,
) {
  try {
    await operation();
  } catch (error) {
    if (error instanceof MockExamError && error.code === expectedCode) return;
    throw error;
  }
  throw new Error(`EXPECTED_${expectedCode}`);
}

async function main() {
  let sessionId: string | undefined;
  let ownerId: string | undefined;
  let otherUserId: string | undefined;
  const marker = `${Date.now()}-${Math.random().toString(36).slice(2)}`;

  try {
    const certification = await db.certification.findUniqueOrThrow({
      where: { slug: ADMIN_SLUG },
      select: {
        id: true,
        examQuestionCount: true,
        examDurationMinutes: true,
        passingScorePercent: true,
        mockExamEnabled: true,
      },
    });
    expect(certification.examQuestionCount === 60, "QUESTION_COUNT_CONFIG");
    expect(certification.examDurationMinutes === 105, "DURATION_CONFIG");
    expect(certification.passingScorePercent === 65, "PASSING_SCORE_CONFIG");
    expect(certification.mockExamEnabled, "MOCK_DISABLED");

    const eligible = await db.question.findMany({
      where: {
        certificationId: certification.id,
        status: "PUBLISHED",
        verifiedAt: { not: null },
        isMockExamEligible: true,
        deletedAt: null,
      },
      select: { id: true },
    });
    expect(eligible.length === 60, "ELIGIBLE_COUNT");

    const catalog = await listMockExamCatalog();
    const administrator = catalog.find(({ id }) => id === certification.id);
    expect(administrator?.canStart, "CATALOG_CANNOT_START");
    expect(administrator.availableQuestionCount === 60, "CATALOG_COUNT");

    const [owner, otherUser] = await db.$transaction([
      db.user.create({
        data: {
          name: "Phase22.5 mock verification",
          email: `phase225-owner-${marker}@example.invalid`,
        },
        select: { id: true },
      }),
      db.user.create({
        data: {
          name: "Phase22.5 ownership verification",
          email: `phase225-other-${marker}@example.invalid`,
        },
        select: { id: true },
      }),
    ]);
    ownerId = owner.id;
    otherUserId = otherUser.id;

    const created = await createMockExamSession(owner.id, certification.id);
    sessionId = created.id;
    let version = created.version;
    const state = await getMockExamState(owner.id, created.id);
    expect(state.questionCount === 60, "SESSION_COUNT");
    expect(state.passingScorePercent === 65, "SESSION_PASSING_SCORE");
    expect(
      state.expiresAt.getTime() - state.startedAt.getTime() === 105 * 60_000,
      "SESSION_DURATION",
    );
    expect(state.questions.length === 60, "STATE_COUNT");
    expect(
      new Set(state.questions.map(({ question }) => question.id)).size === 60,
      "DUPLICATE_QUESTION",
    );
    expect(
      state.questions.every(
        (question, index) => question.position === index + 1,
      ),
      "POSITION_NOT_FIXED",
    );
    expect(
      state.questions.every(({ question }) =>
        question.choices.every(
          (choice) =>
            !Object.hasOwn(choice, "isCorrect") &&
            !Object.hasOwn(choice, "explanation"),
        ),
      ),
      "ANSWER_LEAK_BEFORE_SUBMIT",
    );

    const storedQuestions = await db.mockExamSessionQuestion.findMany({
      where: { mockExamSessionId: created.id },
      orderBy: { position: "asc" },
      include: {
        question: {
          include: {
            choices: { orderBy: { sortOrder: "asc" } },
          },
        },
      },
    });
    expect(storedQuestions.length === 60, "DB_POSITION_COUNT");
    expect(
      storedQuestions.every(
        ({ question }) =>
          question.status === "PUBLISHED" &&
          question.verifiedAt !== null &&
          question.isMockExamEligible,
      ),
      "INELIGIBLE_QUESTION_SELECTED",
    );
    const single = storedQuestions.find(
      ({ question }) => question.questionType === "SINGLE",
    );
    const multiple = storedQuestions.find(
      ({ question }) => question.questionType === "MULTIPLE",
    );
    expect(single, "SINGLE_NOT_FOUND");
    expect(multiple, "MULTIPLE_NOT_FOUND");

    let saved = await saveMockExamAnswer(owner.id, created.id, {
      sessionQuestionId: single.id,
      selectedChoiceIds: [single.question.choices[0].id],
      isMarked: false,
      version,
    });
    version = saved.version;
    saved = await saveMockExamAnswer(owner.id, created.id, {
      sessionQuestionId: single.id,
      selectedChoiceIds: [single.question.choices[1].id],
      isMarked: false,
      version,
    });
    version = saved.version;
    saved = await saveMockExamAnswer(owner.id, created.id, {
      sessionQuestionId: multiple.id,
      selectedChoiceIds: multiple.question.choices
        .slice(0, multiple.question.correctChoiceCount)
        .map(({ id }) => id),
      isMarked: true,
      version,
    });
    version = saved.version;

    const savedState = await getMockExamState(owner.id, created.id);
    expect(
      savedState.questions.find(
        ({ sessionQuestionId }) => sessionQuestionId === single.id,
      )?.selectedChoiceIds[0] === single.question.choices[1].id,
      "ANSWER_CHANGE_NOT_SAVED",
    );
    expect(
      savedState.questions.find(
        ({ sessionQuestionId }) => sessionQuestionId === multiple.id,
      )?.isMarked,
      "REVIEW_MARK_NOT_SAVED",
    );

    await expectMockError(
      () => getMockExamState(otherUser.id, created.id),
      "NOT_FOUND",
    );
    const submitted = await submitMockExam(owner.id, created.id, version);
    expect(submitted.status === "SUBMITTED", "NOT_SUBMITTED");
    expect(submitted.unansweredCount === 58, "UNANSWERED_COUNT");
    const result = await getMockExamResult(owner.id, created.id);
    expect(result.questionCount === 60, "RESULT_COUNT");
    expect(result.unansweredCount === 58, "RESULT_UNANSWERED_COUNT");
    expect(result.categories.length === 8, "CATEGORY_RESULT_COUNT");
    expect(result.passed === result.score >= 65, "SERVER_PASSING_DECISION");
    expect(
      result.questions.every(({ question }) =>
        question.choices.every((choice) => Object.hasOwn(choice, "isCorrect")),
      ),
      "RESULT_ANSWER_MISSING",
    );

    await expectMockError(
      () => submitMockExam(owner.id, created.id, version),
      "ALREADY_SUBMITTED",
    );
    await expectMockError(
      () =>
        saveMockExamAnswer(owner.id, created.id, {
          sessionQuestionId: single.id,
          selectedChoiceIds: [],
          isMarked: false,
          version,
        }),
      "ALREADY_SUBMITTED",
    );

    const publicationCounts = await db.question.groupBy({
      by: ["manualReviewStatus"],
      where: {
        certificationId: certification.id,
        generationBatchId: { not: null },
      },
      _count: true,
    });
    const auditCount = await db.questionPublicationAudit.count({
      where: {
        question: {
          certificationId: certification.id,
          generationBatchId: { not: null },
        },
      },
    });
    const publishedGroups = await db.question.groupBy({
      by: ["categoryId", "difficulty"],
      where: {
        certificationId: certification.id,
        generationBatchId: { not: null },
        status: "PUBLISHED",
        isMockExamEligible: true,
      },
      _count: true,
    });

    console.log(
      JSON.stringify({
        catalogCanStart: true,
        eligibleCount: eligible.length,
        sessionQuestionCount: state.questions.length,
        uniqueQuestionCount: new Set(
          state.questions.map(({ question }) => question.id),
        ).size,
        answerLeakBeforeSubmit: false,
        singleSaved: true,
        multipleSaved: true,
        answerChanged: true,
        reviewMarkSaved: true,
        submittedWithUnanswered: true,
        doubleSubmitRejected: true,
        otherUserRejected: true,
        postSubmitChangeRejected: true,
        categoryResultCount: result.categories.length,
        publicationCounts,
        publishedGroups,
        auditCount,
      }),
    );
  } finally {
    if (sessionId)
      await db.mockExamSession
        .delete({ where: { id: sessionId } })
        .catch(() => undefined);
    if (ownerId || otherUserId)
      await db.user.deleteMany({
        where: {
          id: { in: [ownerId, otherUserId].filter(Boolean) as string[] },
        },
      });
    await db.$disconnect();
  }
}

main().catch((error) => {
  console.error(
    error instanceof Error ? error.message : "PHASE225_MOCK_VERIFY_FAILED",
  );
  process.exitCode = 1;
});
