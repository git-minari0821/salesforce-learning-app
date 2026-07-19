import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Clock3, Target, XCircle } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { MockExamReviewButton } from "@/features/mock-exam/mock-exam-review-button";
import { requireUser } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { getMockExamResult, MockExamError } from "@/services/mock-exam-service";

export default async function MockExamResultPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const user = await requireUser();
  const sessionId = (await params).sessionId;
  let result;
  try {
    result = await getMockExamResult(user.id, sessionId);
  } catch (error) {
    if (error instanceof MockExamError) notFound();
    throw error;
  }
  const incorrectIds = result.questions
    .filter((item) => !item.isCorrect)
    .map((item) => item.question.id);
  return (
    <main className="mx-auto w-full max-w-5xl min-w-0 flex-1 overflow-x-hidden px-4 py-8 sm:px-6">
      <p className="text-sm font-semibold text-sky-700">模試結果</p>
      <h1 className="mt-1 text-2xl font-bold break-words sm:text-3xl">
        {result.certification.name}
      </h1>
      <section
        className={cn(
          "mt-6 rounded-2xl border p-5 text-center sm:p-8",
          result.passed
            ? "border-emerald-300 bg-emerald-50"
            : "border-red-300 bg-red-50",
        )}
      >
        {result.passed ? (
          <CheckCircle2 className="mx-auto size-10 text-emerald-700" />
        ) : (
          <XCircle className="mx-auto size-10 text-red-700" />
        )}
        <p className="mt-2 text-xl font-bold">
          {result.passed ? "合格" : "不合格"}
        </p>
        <p className="mt-2 text-4xl font-bold">{result.score}%</p>
        <p className="mt-2 text-sm text-gray-700">
          合格基準 {result.passingScorePercent}%
        </p>
      </section>
      <section className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Metric label="正解" value={`${result.correctCount}問`} icon={Target} />
        <Metric
          label="回答"
          value={`${result.questionCount - result.unansweredCount}問`}
          icon={CheckCircle2}
        />
        <Metric
          label="未回答"
          value={`${result.unansweredCount}問`}
          icon={XCircle}
        />
        <Metric
          label="所要時間"
          value={`${Math.floor(result.elapsedSeconds / 60)}分${result.elapsedSeconds % 60}秒`}
          icon={Clock3}
        />
      </section>
      <section className="mt-6 rounded-2xl border bg-white p-5">
        <h2 className="text-lg font-bold">カテゴリ別正答率</h2>
        <div className="mt-3 space-y-3">
          {result.categories.map((category) => (
            <div key={category.id} className="min-w-0">
              <div className="flex justify-between gap-3 text-sm">
                <span className="min-w-0 break-words">{category.name}</span>
                <strong>{category.accuracy}%</strong>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-gray-100">
                <div
                  className="h-full bg-sky-600"
                  style={{ width: `${category.accuracy}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <MockExamReviewButton
          certificationId={result.certification.id}
          sessionId={sessionId}
          questionIds={incorrectIds}
        />
        <Link
          href="/mock-exams"
          className={cn(buttonVariants({ variant: "outline" }), "min-h-11")}
        >
          もう一度受験
        </Link>
      </div>
      <section className="mt-8 space-y-4">
        <h2 className="text-xl font-bold">問題別結果と解説</h2>
        {result.questions.map((item) => (
          <article
            key={item.question.id}
            className="min-w-0 rounded-2xl border bg-white p-4 sm:p-6"
          >
            <p
              className={cn(
                "flex items-center gap-2 font-bold",
                item.isCorrect ? "text-emerald-800" : "text-red-800",
              )}
            >
              {item.isCorrect ? (
                <CheckCircle2 className="size-5" />
              ) : (
                <XCircle className="size-5" />
              )}
              問題{item.position}: {item.isCorrect ? "正解" : "不正解"}
            </p>
            <h3 className="mt-3 leading-7 font-semibold break-words whitespace-pre-wrap">
              {item.question.questionText}
            </h3>
            <div className="mt-4 space-y-2">
              {item.question.choices.map((choice) => {
                const selected = item.selectedChoiceIds.includes(choice.id);
                return (
                  <div
                    key={choice.id}
                    className={cn(
                      "rounded-lg border p-3 text-sm",
                      choice.isCorrect && "border-emerald-300 bg-emerald-50",
                      selected &&
                        !choice.isCorrect &&
                        "border-red-300 bg-red-50",
                    )}
                  >
                    <p className="font-medium break-words">
                      {choice.choiceText}
                    </p>
                    <p className="mt-1 text-xs font-semibold">
                      {choice.isCorrect ? "正解選択肢" : "不正解選択肢"}
                      {selected ? "・あなたの選択" : ""}
                    </p>
                    <p className="mt-2 leading-6 break-words whitespace-pre-wrap text-gray-700">
                      {choice.explanation || "選択肢別解説はありません。"}
                    </p>
                  </div>
                );
              })}
            </div>
            <div className="mt-4 rounded-lg bg-sky-50 p-4">
              <h4 className="font-semibold">総合解説</h4>
              <p className="mt-2 leading-7 break-words whitespace-pre-wrap">
                {item.question.explanation}
              </p>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}

function Metric({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: typeof Target;
}) {
  return (
    <div className="rounded-xl border bg-white p-4">
      <Icon className="size-5 text-sky-700" />
      <p className="mt-2 text-xs text-gray-600">{label}</p>
      <p className="mt-1 text-lg font-bold break-words">{value}</p>
    </div>
  );
}
