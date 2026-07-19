import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/permissions";
import {
  getSessionResult,
  PracticeServiceError,
} from "@/services/practice-service";

export default async function PracticeResultPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const user = await requireUser();
  const { sessionId } = await params;
  const result = await loadResult(user.id, sessionId);
  return (
    <main className="mx-auto w-full max-w-4xl min-w-0 flex-1 overflow-x-hidden px-4 py-8 sm:px-6 sm:py-12">
      <p className="font-medium text-sky-700">{result.certification.name}</p>
      <h1 className="mt-2 text-2xl font-bold sm:text-3xl">演習結果</h1>
      <section className="mt-6 grid grid-cols-3 gap-2 rounded-2xl border bg-white p-4 text-center shadow-sm sm:gap-6 sm:p-8">
        <div>
          <p className="text-2xl font-bold sm:text-4xl">{result.total}</p>
          <p className="text-muted-foreground mt-1 text-xs sm:text-sm">
            問題数
          </p>
        </div>
        <div>
          <p className="text-2xl font-bold text-emerald-700 sm:text-4xl">
            {result.correctCount}
          </p>
          <p className="text-muted-foreground mt-1 text-xs sm:text-sm">
            正解数
          </p>
        </div>
        <div>
          <p className="text-2xl font-bold sm:text-4xl">{result.accuracy}%</p>
          <p className="text-muted-foreground mt-1 text-xs sm:text-sm">
            正答率
          </p>
        </div>
      </section>
      <section className="mt-8">
        <h2 className="text-lg font-semibold">カテゴリ別結果</h2>
        <div className="mt-3 space-y-3">
          {result.categories.map((category) => (
            <div
              key={category.name}
              className="flex min-w-0 items-center justify-between gap-3 rounded-xl border bg-white p-4"
            >
              <span className="min-w-0 font-medium break-words">
                {category.name}
              </span>
              <span className="shrink-0 text-sm">
                {category.correct} / {category.total} 正解
              </span>
            </div>
          ))}
        </div>
      </section>
      <section className="mt-8">
        <div className="flex items-center gap-2">
          <XCircle className="size-5 text-red-700" />
          <h2 className="text-lg font-semibold">間違えた問題</h2>
        </div>
        {result.incorrectQuestions.length ? (
          <ol className="mt-3 space-y-3">
            {result.incorrectQuestions.map((question) => (
              <li
                key={question.id}
                className="min-w-0 rounded-xl border bg-white p-4"
              >
                <p className="text-muted-foreground text-xs">
                  問題 {question.position}・{question.categoryName}
                </p>
                <p className="mt-2 text-sm leading-6 break-words">
                  {question.text}
                </p>
              </li>
            ))}
          </ol>
        ) : (
          <div className="mt-3 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <CheckCircle2 className="size-6 shrink-0 text-emerald-700" />
            <p className="font-medium">全問正解です。お見事です！</p>
          </div>
        )}
      </section>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button
          size="lg"
          render={
            <Link
              href={`/practice/setup?certificationId=${result.certification.id}`}
            />
          }
        >
          <RotateCcw />
          もう一度演習
        </Button>
        <Button size="lg" variant="outline" render={<Link href="/dashboard" />}>
          ダッシュボードへ戻る
        </Button>
      </div>
    </main>
  );
}

async function loadResult(userId: string, sessionId: string) {
  try {
    return await getSessionResult(userId, sessionId);
  } catch (error) {
    if (error instanceof PracticeServiceError) notFound();
    throw error;
  }
}
