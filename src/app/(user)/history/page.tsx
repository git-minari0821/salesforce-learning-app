import Link from "next/link";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  History,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { buildHistoryPageHref } from "@/lib/history-query";
import { requireUser } from "@/lib/permissions";
import { describeHistoryCount } from "@/lib/review-scope";
import { historyFilterSchema } from "@/schemas/history";
import {
  getHistoryFilterOptions,
  listLearningHistory,
  listMasterySessionHistory,
} from "@/services/history-service";
import { countIncorrectQuestions } from "@/services/review-service";

type SearchParams = Record<string, string | string[] | undefined>;

export default async function HistoryPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const user = await requireUser();
  const raw = await searchParams;
  const value = (key: string) =>
    typeof raw[key] === "string" ? raw[key] : undefined;
  const filters = historyFilterSchema.parse({
    period: value("period"),
    certificationId: value("certificationId"),
    categoryId: value("categoryId"),
    result: value("result"),
    page: value("page"),
  });
  const [history, certifications, masterySessions, reviewQuestionCount] =
    await Promise.all([
      listLearningHistory(user.id, filters),
      getHistoryFilterOptions(),
      listMasterySessionHistory(user.id),
      filters.result === "incorrect"
        ? countIncorrectQuestions(user.id)
        : Promise.resolve(0),
    ]);
  const count = describeHistoryCount({
    answerCount: history.totalItems,
    questionCount: history.totalQuestions,
    result: filters.result,
    period: filters.period,
    reviewQuestionCount,
  });
  const categories = filters.certificationId
    ? (certifications.find(({ id }) => id === filters.certificationId)
        ?.categories ?? [])
    : certifications.flatMap(({ categories }) => categories);
  const dateFormatter = new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    dateStyle: "medium",
    timeStyle: "short",
  });
  return (
    <main className="mx-auto w-full max-w-6xl min-w-0 flex-1 overflow-x-hidden px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex items-center gap-3">
        <History className="size-7 text-sky-700" />
        <h1 className="text-2xl font-bold sm:text-3xl">学習履歴</h1>
      </div>
      <form
        className="mt-6 grid gap-3 rounded-xl border bg-white p-4 sm:grid-cols-2 lg:grid-cols-5"
        action="/history"
      >
        <label className="text-sm font-medium">
          期間
          <select
            name="period"
            defaultValue={filters.period}
            className="mt-1 block h-11 w-full rounded-lg border bg-white px-3"
          >
            <option value="7">直近7日</option>
            <option value="30">直近30日</option>
            <option value="90">直近90日</option>
            <option value="all">全期間</option>
          </select>
        </label>
        <label className="text-sm font-medium">
          資格
          <select
            name="certificationId"
            defaultValue={filters.certificationId}
            className="mt-1 block h-11 w-full min-w-0 rounded-lg border bg-white px-3"
          >
            <option value="">すべて</option>
            {certifications.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium">
          カテゴリ
          <select
            name="categoryId"
            defaultValue={filters.categoryId}
            className="mt-1 block h-11 w-full min-w-0 rounded-lg border bg-white px-3"
          >
            <option value="">すべて</option>
            {categories.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium">
          正誤
          <select
            name="result"
            defaultValue={filters.result}
            className="mt-1 block h-11 w-full rounded-lg border bg-white px-3"
          >
            <option value="all">すべて</option>
            <option value="correct">正解</option>
            <option value="incorrect">不正解</option>
          </select>
        </label>
        <Button type="submit" className="h-11 self-end">
          絞り込む
        </Button>
      </form>
      <details className="mt-6 rounded-xl border bg-white p-4" open>
        <summary className="min-h-11 cursor-pointer font-bold">
          正解するまで復習の履歴
        </summary>
        {!masterySessions.length ? (
          <p className="mt-3 text-sm text-slate-600">
            復習セッションはまだありません。
          </p>
        ) : (
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {masterySessions.map((session) => (
              <article key={session.id} className="rounded-xl bg-slate-50 p-4">
                <h2 className="font-bold">{session.certification.name}</h2>
                <p className="mt-2 text-sm">
                  開始 {session.initialQuestionCount}問・{session.currentRound}
                  周目・累計{session.totalAnswerCount}回答
                </p>
                <p className="mt-1 text-sm">
                  {session.status === "COMPLETED"
                    ? "周回完了"
                    : `途中・残り${session.requestedCount - session.totalAnswerCount}問`}
                </p>
                {session.status === "IN_PROGRESS" && (
                  <Link
                    href={`/practice/session/${session.id}`}
                    className="mt-3 inline-flex min-h-11 items-center rounded-lg bg-blue-700 px-4 text-sm font-bold text-white"
                  >
                    再開
                  </Link>
                )}
              </article>
            ))}
          </div>
        )}
      </details>
      <div className="mt-6 flex items-center justify-between text-sm">
        <p data-testid="history-count">{count.label}</p>
        <p>
          {history.page} / {history.totalPages}ページ
        </p>
      </div>
      {count.reviewNote && (
        <p className="mt-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-950">
          {count.reviewNote}{" "}
          <Link href="/review" className="font-bold text-blue-700 underline">
            復習ページへ
          </Link>
        </p>
      )}
      {history.items.length ? (
        <ol className="mt-3 space-y-3">
          {history.items.map((answer) => (
            <li
              key={answer.id}
              className="min-w-0 rounded-xl border bg-white p-4 sm:p-5"
            >
              <div className="flex min-w-0 items-start gap-3">
                {answer.isCorrect ? (
                  <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-700" />
                ) : (
                  <XCircle className="mt-0.5 size-5 shrink-0 text-red-700" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-600">
                    <span
                      className={
                        answer.isCorrect
                          ? "font-semibold text-emerald-800"
                          : "font-semibold text-red-800"
                      }
                    >
                      {answer.isCorrect ? "正解" : "不正解"}
                    </span>
                    <time>{dateFormatter.format(answer.answeredAt)}</time>
                    {answer.responseTimeMs != null && (
                      <span>{Math.round(answer.responseTimeMs / 1000)}秒</span>
                    )}
                  </div>
                  <p className="mt-2 leading-7 font-medium break-words">
                    {answer.question.questionText}
                  </p>
                  <p className="text-muted-foreground mt-2 text-xs break-words">
                    {answer.question.certification.name} /{" "}
                    {answer.question.category.name}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <section className="mt-4 rounded-xl border border-dashed p-8 text-center">
          <History className="mx-auto size-8 text-gray-400" />
          <h2 className="mt-3 font-semibold">該当する学習履歴はありません</h2>
          <p className="text-muted-foreground mt-2 text-sm">
            条件を変更するか、問題演習を始めてください。
          </p>
          <Button className="mt-5" render={<Link href="/certifications" />}>
            資格を選ぶ
          </Button>
        </section>
      )}
      <nav
        aria-label="ページネーション"
        className="mt-6 flex items-center justify-center gap-3"
      >
        <Button
          variant="outline"
          disabled={history.page <= 1}
          render={
            history.page > 1 ? (
              <Link href={buildHistoryPageHref(filters, history.page - 1)} />
            ) : undefined
          }
        >
          <ChevronLeft />
          前へ
        </Button>
        <span className="text-sm">
          {history.page} / {history.totalPages}
        </span>
        <Button
          variant="outline"
          disabled={history.page >= history.totalPages}
          render={
            history.page < history.totalPages ? (
              <Link href={buildHistoryPageHref(filters, history.page + 1)} />
            ) : undefined
          }
        >
          次へ
          <ChevronRight />
        </Button>
      </nav>
    </main>
  );
}
