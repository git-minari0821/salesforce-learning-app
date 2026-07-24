import Link from "next/link";
import { AlertTriangle, ArrowRight, Clock3, History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/permissions";
import { getDashboardStats } from "@/services/statistics-service";
import { LearningGoalCard } from "@/features/dashboard/learning-goal-card";
import { LearningInsights } from "@/features/dashboard/learning-insights";
import { listLearningHistory } from "@/services/history-service";

export default async function DashboardPage() {
  const user = await requireUser();
  const [stats, history] = await Promise.all([
    getDashboardStats(user.id),
    listLearningHistory(user.id, {
      period: "all",
      certificationId: "",
      categoryId: "",
      result: "all",
      page: 1,
    }),
  ]);
  return (
    <main className="mx-auto w-full max-w-7xl min-w-0 flex-1 overflow-x-hidden px-4 py-8 sm:px-6 sm:py-12">
      <p className="text-xs font-bold tracking-[0.16em] text-blue-700 uppercase">
        Learning dashboard
      </p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight break-words sm:text-3xl">
        {user.name ?? user.email} さんのダッシュボード
      </h1>
      <p className="mt-2 text-sm text-slate-500">
        今日の一歩を積み重ねて、合格へ近づきましょう。
      </p>
      <div className="mt-6">
        <LearningGoalCard
          initial={stats.goal}
          today={stats.today}
          currentStreak={stats.currentStreak}
          longestStreak={stats.longestStreak}
        />
      </div>
      {stats.totalAnswers === 0 && (
        <section className="mt-6 rounded-2xl border border-sky-200 bg-sky-50 p-5 sm:p-6">
          <h2 className="font-semibold">最初の学習を始めましょう</h2>
          <p className="mt-2 text-sm leading-6 text-gray-700">
            資格とカテゴリを選んで問題演習を始めると、ここに学習状況が表示されます。
          </p>
          <Button className="mt-4" render={<Link href="/certifications" />}>
            資格を選ぶ
          </Button>
        </section>
      )}
      <LearningInsights
        certifications={stats.certificationInsights}
        calendar={stats.calendar}
        defaultCertificationId={stats.lastStudiedCertificationId}
      />
      <div className="mt-10 grid min-w-0 gap-6 lg:grid-cols-2">
        <section className="min-w-0 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="size-5 text-amber-700" />
              <h2 className="text-xl font-bold">苦手カテゴリ TOP 3</h2>
            </div>
            <Link
              href="/review"
              className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-blue-700 hover:underline"
            >
              復習へ
              <ArrowRight className="size-4" />
            </Link>
          </div>
          {stats.weakCategories.length ? (
            <div className="mt-4 space-y-3">
              {stats.weakCategories.slice(0, 3).map((category, index) => (
                <article
                  key={category.categoryId}
                  className="flex min-w-0 items-center gap-4 rounded-2xl border border-amber-100 bg-amber-50/70 p-4"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-amber-200 text-sm font-black text-amber-950">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold break-words">{category.name}</p>
                    <p className="mt-1 text-xs break-words text-slate-500">
                      {category.certificationName}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-bold text-red-700">
                      {category.accuracyRate}%
                    </p>
                    <p className="text-xs text-slate-500">
                      {category.answerCount}回答
                    </p>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground mt-3 rounded-xl border border-dashed p-5 text-sm">
              回答数5件以上・正答率70%未満のカテゴリはありません。
            </p>
          )}
        </section>
        <section className="min-w-0 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Clock3 className="size-5 text-blue-700" />
              <h2 className="text-xl font-bold">最近の学習履歴</h2>
            </div>
            <Link
              href="/history"
              className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-blue-700 hover:underline"
            >
              すべて見る
              <ArrowRight className="size-4" />
            </Link>
          </div>
          {history.items.length ? (
            <div className="mt-4 divide-y divide-slate-100">
              {history.items.slice(0, 5).map((item) => (
                <article
                  key={item.id}
                  className="grid min-w-0 grid-cols-[1fr_auto] gap-3 py-3"
                >
                  <div className="min-w-0">
                    <p className="line-clamp-1 text-sm font-bold">
                      {item.question.questionText}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {item.question.category.name}・
                      {new Intl.DateTimeFormat("ja-JP", {
                        timeZone: "Asia/Tokyo",
                        month: "numeric",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      }).format(item.answeredAt)}
                    </p>
                  </div>
                  <span
                    className={`h-fit rounded-full px-3 py-1 text-xs font-bold ${
                      item.isCorrect
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-red-100 text-red-800"
                    }`}
                  >
                    {item.isCorrect ? "正解" : "要復習"}
                  </span>
                </article>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground mt-3 rounded-xl border border-dashed p-5 text-sm">
              学習履歴はまだありません。
            </p>
          )}
        </section>
      </div>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button size="lg" render={<Link href="/certifications" />}>
          学習を始める
        </Button>
        <Button size="lg" variant="outline" render={<Link href="/history" />}>
          <History />
          学習履歴を見る
        </Button>
        <Button size="lg" variant="outline" render={<Link href="/review" />}>
          間違えた問題
        </Button>
        <Button size="lg" variant="outline" render={<Link href="/favorites" />}>
          お気に入り
        </Button>
      </div>
    </main>
  );
}
