"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  CheckCircle2,
  ChevronRight,
  Circle,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { FavoriteButton } from "@/features/favorites/favorite-button";
import { AiTutor } from "@/features/practice/ai-tutor";
import { QuestionFeedback } from "@/features/practice/question-feedback";
import { cn } from "@/lib/utils";

type Question = {
  questionId: string;
  sessionId: string;
  practiceSessionQuestionId: string;
  position: number;
  total: number;
  certificationName: string;
  mode: "STANDARD" | "MASTER_UNTIL_CORRECT";
  currentRound: number;
  initialQuestionCount: number;
  totalAnswerCount: number;
  masteryState: "UNLEARNED" | "REVIEW_REQUIRED" | "LEARNING" | "MASTERED";
  categoryName: string;
  questionText: string;
  questionType: "SINGLE" | "MULTIPLE";
  correctChoiceCount: number;
  isFavorite: boolean;
  choices: { id: string; text: string; sortOrder: number }[];
};

type AnswerResult = {
  answerId: string;
  isCorrect: boolean;
  selectedChoiceIds: string[];
  correctChoiceIds: string[];
  explanation: string;
  sourceUrl: string | null;
  choices: { id: string; isCorrect: boolean; explanation: string | null }[];
  isLastQuestion: boolean;
  nextSessionUrl?: string | null;
};

export function QuestionCard({ question }: { question: Question }) {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>([]);
  const [result, setResult] = useState<AnswerResult>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const multiple = question.questionType === "MULTIPLE";

  function toggle(choiceId: string) {
    if (result || pending) return;
    if (!multiple) {
      setSelected([choiceId]);
      return;
    }
    setSelected((current) =>
      current.includes(choiceId)
        ? current.filter((id) => id !== choiceId)
        : current.length < question.correctChoiceCount
          ? [...current, choiceId]
          : current,
    );
  }

  async function answer() {
    setPending(true);
    setError(undefined);
    const response = await fetch(
      `/api/practice/sessions/${question.sessionId}/answers`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          practiceSessionQuestionId: question.practiceSessionQuestionId,
          selectedChoiceIds: selected,
        }),
      },
    );
    const body = await response.json();
    if (!response.ok) {
      setError(
        body.error?.message ??
          "回答を保存できませんでした。もう一度お試しください。",
      );
      setPending(false);
      return;
    }
    setResult(body);
    setPending(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function next() {
    if (result?.nextSessionUrl) router.push(result.nextSessionUrl);
    else if (result?.isLastQuestion)
      router.push(`/practice/result/${question.sessionId}`);
    else router.refresh();
  }

  return (
    <main className="mx-auto w-full max-w-3xl min-w-0 flex-1 overflow-x-hidden px-4 pt-6 pb-28 sm:px-6 sm:pt-10 lg:pb-12">
      <header className="min-w-0">
        {question.mode === "MASTER_UNTIL_CORRECT" && (
          <div className="mb-4 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm">
            <p className="font-bold">
              正解するまで復習・{question.currentRound}周目
            </p>
            <p className="mt-1 text-slate-700">
              開始時 {question.initialQuestionCount}問・この周回 残り
              {question.total - question.position + 1}問・累計回答
              {question.totalAnswerCount}問
            </p>
          </div>
        )}
        <div className="flex min-w-0 items-center justify-between gap-3 text-xs sm:text-sm">
          <span className="min-w-0 truncate font-medium text-sky-700">
            {question.certificationName}
          </span>
          <span className="shrink-0 font-semibold">
            {question.position} / {question.total}
          </span>
        </div>
        <div
          className="mt-3 h-2 overflow-hidden rounded-full bg-gray-100"
          aria-label={`進捗 ${question.position}/${question.total}`}
        >
          <div
            className="h-full rounded-full bg-sky-600 transition-all"
            style={{ width: `${(question.position / question.total) * 100}%` }}
          />
        </div>
      </header>
      <article className="mt-6 min-w-0 sm:mt-8">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-sky-50 px-3 py-1 font-medium text-sky-800">
              {question.categoryName}
            </span>
            <span className="rounded-full bg-gray-100 px-3 py-1 font-medium">
              {multiple ? "複数選択" : "単一選択"}
            </span>
          </div>
          <span className="rounded-full bg-violet-50 px-3 py-1 font-bold text-violet-900">
            定着:{" "}
            {question.masteryState === "UNLEARNED"
              ? "未学習"
              : question.masteryState === "REVIEW_REQUIRED"
                ? "要復習"
                : question.masteryState === "LEARNING"
                  ? "学習中"
                  : "定着"}
          </span>
          <FavoriteButton
            questionId={question.questionId}
            initialFavorite={question.isFavorite}
          />
        </div>
        <p className="mt-4 text-sm font-semibold text-gray-700">
          {multiple
            ? `${question.correctChoiceCount}つ選択してください`
            : "1つ選択してください"}
        </p>
        <h1 className="mt-3 text-lg leading-8 font-semibold break-words sm:text-xl sm:leading-9">
          {question.questionText}
        </h1>
        <div
          className="mt-6 space-y-3"
          role={multiple ? "group" : "radiogroup"}
          aria-label="選択肢"
        >
          {question.choices.map((choice) => {
            const checked = selected.includes(choice.id);
            const feedback = result?.choices.find(({ id }) => id === choice.id);
            const isCorrectChoice = feedback?.isCorrect;
            const selectedWrong = Boolean(
              result && checked && !isCorrectChoice,
            );
            return (
              <label
                key={choice.id}
                className={cn(
                  "flex min-h-16 w-full min-w-0 cursor-pointer items-start gap-3 rounded-xl border-2 p-4 text-left transition focus-within:ring-3 focus-within:ring-sky-200 sm:p-5",
                  !result && checked && "border-sky-600 bg-sky-50",
                  !result && !checked && "border-gray-200 hover:border-sky-300",
                  result &&
                    isCorrectChoice &&
                    "border-emerald-600 bg-emerald-50",
                  selectedWrong && "border-red-600 bg-red-50",
                  result &&
                    !isCorrectChoice &&
                    !selectedWrong &&
                    "cursor-default border-gray-200",
                )}
              >
                <input
                  className="sr-only"
                  type={multiple ? "checkbox" : "radio"}
                  name="choice"
                  checked={checked}
                  onChange={() => toggle(choice.id)}
                  disabled={Boolean(result)}
                />
                <span aria-hidden="true" className="mt-0.5 shrink-0">
                  {result && isCorrectChoice ? (
                    <CheckCircle2 className="size-6 text-emerald-700" />
                  ) : selectedWrong ? (
                    <XCircle className="size-6 text-red-700" />
                  ) : checked ? (
                    <span
                      className={cn(
                        "flex size-6 items-center justify-center bg-sky-700 text-white",
                        multiple ? "rounded-md" : "rounded-full",
                      )}
                    >
                      <Check className="size-4" />
                    </span>
                  ) : (
                    <Circle className="size-6 text-gray-400" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block leading-7 break-words">
                    {choice.text}
                  </span>
                  {result && isCorrectChoice && (
                    <span className="mt-2 block text-sm font-semibold text-emerald-800">
                      正解選択肢{checked ? "・あなたの選択" : ""}
                    </span>
                  )}
                  {selectedWrong && (
                    <span className="mt-2 block text-sm font-semibold text-red-800">
                      あなたの選択・不正解
                    </span>
                  )}
                  {result && feedback?.explanation && (
                    <span className="mt-2 block text-sm leading-6 break-words text-gray-700">
                      {feedback.explanation}
                    </span>
                  )}
                </span>
              </label>
            );
          })}
        </div>
        {result && (
          <section
            aria-live="polite"
            className={cn(
              "mt-8 rounded-xl border-2 p-5 sm:p-6",
              result.isCorrect
                ? "border-emerald-600 bg-emerald-50"
                : "border-red-600 bg-red-50",
            )}
          >
            <div className="flex items-center gap-3">
              {result.isCorrect ? (
                <CheckCircle2 className="size-7 shrink-0 text-emerald-700" />
              ) : (
                <XCircle className="size-7 shrink-0 text-red-700" />
              )}
              <h2 className="text-xl font-bold">
                {result.isCorrect ? "正解です" : "不正解です"}
              </h2>
            </div>
            <div className="mt-5 rounded-lg bg-white/80 p-4">
              <h3 className="font-semibold">解説</h3>
              <p className="mt-2 text-sm leading-7 break-words whitespace-pre-wrap sm:text-base">
                {result.explanation}
              </p>
              {result.sourceUrl && (
                <a
                  href={result.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-block text-sm break-all text-sky-700 underline"
                >
                  出典を確認する
                </a>
              )}
            </div>
            <AiTutor
              answerId={result.answerId}
              questionId={question.questionId}
            />
            <QuestionFeedback
              questionId={question.questionId}
              answerId={result.answerId}
            />
          </section>
        )}
        {error && (
          <p
            role="alert"
            aria-live="assertive"
            className="mt-5 rounded-lg bg-red-50 p-4 text-sm text-red-800"
          >
            {error}
          </p>
        )}
      </article>
      <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-white/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur lg:static lg:mt-8 lg:border-0 lg:bg-transparent lg:p-0">
        <div className="mx-auto max-w-3xl">
          {result ? (
            <Button
              type="button"
              size="lg"
              className="h-12 w-full text-base sm:w-auto sm:min-w-52"
              onClick={next}
            >
              {result.nextSessionUrl
                ? "次の周回へ"
                : result.isLastQuestion
                  ? "結果を見る"
                  : "次の問題へ"}
              <ChevronRight />
            </Button>
          ) : (
            <>
              <p className="mb-2 text-center text-xs text-gray-600 lg:text-left">
                {selected.length} / {question.correctChoiceCount} 選択
              </p>
              <Button
                type="button"
                size="lg"
                className="h-12 w-full text-base sm:w-auto sm:min-w-52"
                disabled={
                  selected.length !== question.correctChoiceCount || pending
                }
                onClick={answer}
              >
                {pending ? "回答を保存中…" : "回答する"}
              </Button>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
