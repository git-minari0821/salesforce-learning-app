import "dotenv/config";

import { db } from "../src/lib/db";
import {
  createMockExamSession,
  getMockExamResult,
  getMockExamState,
  MockExamError,
  saveMockExamAnswer,
  submitMockExam,
} from "../src/services/mock-exam-service";

const TARGETS = [
  {
    slug: "salesforce-certified-administrator",
    duration: 105,
    passing: 65,
  },
  {
    slug: "salesforce-certified-platform-app-builder",
    duration: 105,
    passing: 63,
  },
  {
    slug: "salesforce-certified-platform-developer-i",
    duration: 105,
    passing: 68,
  },
  {
    slug: "salesforce-certified-platform-developer-ii",
    duration: 120,
    passing: 70,
  },
  {
    slug: "salesforce-certified-javascript-developer-i",
    duration: 105,
    passing: 65,
  },
  {
    slug: "salesforce-certified-sales-cloud-consultant",
    duration: 105,
    passing: 69,
  },
  {
    slug: "salesforce-certified-service-cloud-consultant",
    duration: 105,
    passing: 67,
  },
  {
    slug: "salesforce-certified-experience-cloud-consultant",
    duration: 105,
    passing: 65,
  },
  {
    slug: "salesforce-certified-field-service-consultant",
    duration: 105,
    passing: 63,
  },
] as const;

function expect(value: unknown, code: string): asserts value {
  if (!value) throw new Error(code);
}

async function expectError(operation: () => Promise<unknown>, code: string) {
  try {
    await operation();
  } catch (error) {
    if (error instanceof MockExamError && error.code === code) return;
    throw error;
  }
  throw new Error(`EXPECTED_${code}`);
}

async function main() {
  const marker = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const users = await db.$transaction([
    db.user.create({
      data: { name: "Phase27 owner", email: `p27-o-${marker}@example.invalid` },
      select: { id: true },
    }),
    db.user.create({
      data: { name: "Phase27 other", email: `p27-x-${marker}@example.invalid` },
      select: { id: true },
    }),
  ]);
  const sessionIds: string[] = [];
  const results = [];
  try {
    for (const target of TARGETS) {
      const certification = await db.certification.findUniqueOrThrow({
        where: { slug: target.slug },
        select: {
          id: true,
          mockExamEnabled: true,
          examQuestionCount: true,
          examDurationMinutes: true,
          passingScorePercent: true,
        },
      });
      expect(certification.mockExamEnabled, `${target.slug}:DISABLED`);
      expect(certification.examQuestionCount === 60, `${target.slug}:COUNT`);
      expect(
        certification.examDurationMinutes === target.duration,
        `${target.slug}:DURATION`,
      );
      expect(
        certification.passingScorePercent === target.passing,
        `${target.slug}:PASSING`,
      );
      const eligible = await db.question.count({
        where: {
          certificationId: certification.id,
          status: "PUBLISHED",
          verifiedAt: { not: null },
          isMockExamEligible: true,
          deletedAt: null,
        },
      });
      expect(eligible >= 60, `${target.slug}:ELIGIBLE_${eligible}`);

      const created = await createMockExamSession(
        users[0].id,
        certification.id,
      );
      sessionIds.push(created.id);
      let version = created.version;
      const state = await getMockExamState(users[0].id, created.id);
      expect(state.questions.length === 60, `${target.slug}:SESSION_COUNT`);
      expect(
        new Set(state.questions.map(({ question }) => question.id)).size === 60,
        `${target.slug}:DUPLICATE`,
      );
      expect(
        state.questions.every(({ question }) =>
          question.choices.every(
            (choice) =>
              !Object.hasOwn(choice, "isCorrect") &&
              !Object.hasOwn(choice, "explanation"),
          ),
        ),
        `${target.slug}:ANSWER_LEAK`,
      );

      const stored = await db.mockExamSessionQuestion.findMany({
        where: { mockExamSessionId: created.id },
        include: {
          question: {
            include: { choices: { orderBy: { sortOrder: "asc" } } },
          },
        },
        orderBy: { position: "asc" },
      });
      const single = stored.find(
        ({ question }) => question.questionType === "SINGLE",
      );
      const multiple = stored.find(
        ({ question }) => question.questionType === "MULTIPLE",
      );
      expect(single, `${target.slug}:NO_SINGLE`);
      expect(multiple, `${target.slug}:NO_MULTIPLE`);

      let saved = await saveMockExamAnswer(users[0].id, created.id, {
        sessionQuestionId: single.id,
        selectedChoiceIds: [single.question.choices[0].id],
        isMarked: false,
        version,
      });
      version = saved.version;
      saved = await saveMockExamAnswer(users[0].id, created.id, {
        sessionQuestionId: single.id,
        selectedChoiceIds: [single.question.choices[1].id],
        isMarked: true,
        version,
      });
      version = saved.version;
      saved = await saveMockExamAnswer(users[0].id, created.id, {
        sessionQuestionId: multiple.id,
        selectedChoiceIds: multiple.question.choices
          .slice(0, multiple.question.correctChoiceCount)
          .map(({ id }) => id),
        isMarked: false,
        version,
      });
      version = saved.version;

      await expectError(
        () => getMockExamState(users[1].id, created.id),
        "NOT_FOUND",
      );
      const submitted = await submitMockExam(users[0].id, created.id, version);
      const result = await getMockExamResult(users[0].id, created.id);
      expect(submitted.unansweredCount === 58, `${target.slug}:UNANSWERED`);
      expect(result.questionCount === 60, `${target.slug}:RESULT_COUNT`);
      expect(
        result.passed === result.score >= target.passing,
        `${target.slug}:PASS_DECISION`,
      );
      await expectError(
        () => submitMockExam(users[0].id, created.id, version),
        "ALREADY_SUBMITTED",
      );
      await expectError(
        () =>
          saveMockExamAnswer(users[0].id, created.id, {
            sessionQuestionId: single.id,
            selectedChoiceIds: [],
            isMarked: false,
            version,
          }),
        "ALREADY_SUBMITTED",
      );
      results.push({
        slug: target.slug,
        eligible,
        selected: stored.length,
        unique: new Set(stored.map(({ questionId }) => questionId)).size,
        duration: certification.examDurationMinutes,
        passing: certification.passingScorePercent,
        answerLeak: 0,
        categoryResults: result.categories.length,
      });
    }
    console.log(JSON.stringify({ results }));
  } finally {
    await db.mockExamSession.deleteMany({ where: { id: { in: sessionIds } } });
    await db.user.deleteMany({
      where: { id: { in: users.map(({ id }) => id) } },
    });
    await db.$disconnect();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "VERIFY_FAILED");
  process.exitCode = 1;
});
