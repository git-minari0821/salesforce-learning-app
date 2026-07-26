import "dotenv/config";
import { db } from "../src/lib/db";
import { applyChoiceOrder, createChoiceOrder } from "../src/lib/choice-order";

const ROLLBACK = "PHASE34_VERIFY_ROLLBACK";

async function main() {
  let result: Record<string, unknown> | undefined;
  try {
    await db.$transaction(async (tx) => {
      const user = await tx.user.findFirstOrThrow({
        where: { isActive: true },
        select: { id: true },
      });
      const certification = await tx.certification.findUniqueOrThrow({
        where: { slug: "salesforce-certified-platform-administrator-ii" },
        select: { id: true },
      });
      const questions = await tx.question.findMany({
        where: {
          certificationId: certification.id,
          status: "PUBLISHED",
          deletedAt: null,
          questionType: { in: ["SINGLE", "MULTIPLE"] },
        },
        distinct: ["questionType"],
        include: { choices: { orderBy: { sortOrder: "asc" } } },
        orderBy: { id: "asc" },
      });
      if (
        !questions.some(({ questionType }) => questionType === "SINGLE") ||
        !questions.some(({ questionType }) => questionType === "MULTIPLE")
      )
        throw new Error("SINGLE_OR_MULTIPLE_NOT_FOUND");

      const practice = await tx.practiceSession.create({
        data: {
          userId: user.id,
          certificationId: certification.id,
          target: "SELECTED",
          order: "RANDOM",
          requestedCount: questions.length,
          initialQuestionCount: questions.length,
          questions: {
            create: questions.map((question, index) => ({
              questionId: question.id,
              position: index,
              choiceOrder: createChoiceOrder(
                question.choices,
                () => (index + 1) / 10,
              ),
            })),
          },
        },
        include: { questions: { orderBy: { position: "asc" } } },
      });
      const mock = await tx.mockExamSession.create({
        data: {
          userId: user.id,
          certificationId: certification.id,
          expiresAt: new Date(Date.now() + 105 * 60_000),
          questionCount: questions.length,
          durationMinutes: 105,
          passingScorePercent: 65,
          questions: {
            create: questions.map((question, index) => ({
              questionId: question.id,
              position: index,
              choiceOrder: createChoiceOrder(
                question.choices,
                () => (index + 3) / 10,
              ),
            })),
          },
        },
        include: { questions: { orderBy: { position: "asc" } } },
      });

      const practiceReloaded = await tx.practiceSession.findUniqueOrThrow({
        where: { id: practice.id },
        include: { questions: { orderBy: { position: "asc" } } },
      });
      const mockReloaded = await tx.mockExamSession.findUniqueOrThrow({
        where: { id: mock.id },
        include: { questions: { orderBy: { position: "asc" } } },
      });
      const stablePractice =
        JSON.stringify(practice.questions.map((item) => item.choiceOrder)) ===
        JSON.stringify(
          practiceReloaded.questions.map((item) => item.choiceOrder),
        );
      const stableMock =
        JSON.stringify(mock.questions.map((item) => item.choiceOrder)) ===
        JSON.stringify(mockReloaded.questions.map((item) => item.choiceOrder));
      const completeOrders = [...practice.questions, ...mock.questions].every(
        (item) => item.choiceOrder.length === 4 && new Set(item.choiceOrder).size === 4,
      );
      const renderedTypes = questions.map((question, index) => ({
        type: question.questionType,
        practiceCorrectPositions: applyChoiceOrder(
          question.choices,
          practice.questions[index].choiceOrder,
        )
          .map((choice, position) => (choice.isCorrect ? position : -1))
          .filter((position) => position >= 0),
        mockCorrectPositions: applyChoiceOrder(
          question.choices,
          mock.questions[index].choiceOrder,
        )
          .map((choice, position) => (choice.isCorrect ? position : -1))
          .filter((position) => position >= 0),
      }));
      result = {
        stablePractice,
        stableMock,
        completeOrders,
        renderedTypes,
        transactionRolledBack: true,
      };
      throw new Error(ROLLBACK);
    });
  } catch (error) {
    if (!(error instanceof Error) || error.message !== ROLLBACK) throw error;
  }
  console.log(JSON.stringify(result));
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "VERIFY_FAILED");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
