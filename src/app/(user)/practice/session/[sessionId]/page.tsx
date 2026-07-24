import { notFound, redirect } from "next/navigation";
import { QuestionCard } from "@/features/practice/question-card";
import { requireUser } from "@/lib/permissions";
import {
  getCurrentSessionQuestion,
  PracticeServiceError,
} from "@/services/practice-service";

export default async function PracticeSessionPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const user = await requireUser();
  const { sessionId } = await params;
  const item = await loadCurrentQuestion(user.id, sessionId);
  return (
    <QuestionCard
      key={item.id}
      question={{
        sessionId,
        questionId: item.question.id,
        practiceSessionQuestionId: item.id,
        position: item.position,
        total: item.practiceSession._count.questions,
        certificationName: item.practiceSession.certification.name,
        mode: item.practiceSession.mode,
        currentRound: item.practiceSession.currentRound,
        initialQuestionCount: item.practiceSession.initialQuestionCount,
        totalAnswerCount: item.practiceSession.totalAnswerCount,
        masteryState: item.masteryState,
        categoryName: item.question.category.name,
        questionText: item.question.questionText,
        questionType: item.question.questionType,
        correctChoiceCount: item.question.correctChoiceCount,
        isFavorite: item.question.favorites.length > 0,
        choices: item.question.choices.map((choice) => ({
          id: choice.id,
          text: choice.choiceText,
          sortOrder: choice.sortOrder,
        })),
      }}
    />
  );
}

async function loadCurrentQuestion(userId: string, sessionId: string) {
  try {
    return await getCurrentSessionQuestion(userId, sessionId);
  } catch (error) {
    if (
      error instanceof PracticeServiceError &&
      error.code === "SESSION_NOT_ACTIVE"
    )
      redirect(`/practice/result/${sessionId}`);
    notFound();
  }
}
