import Link from "next/link";
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Flame,
  History,
  Target,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/permissions";
import { getDashboardStats } from "@/services/statistics-service";
import { LearningGoalCard } from "@/features/dashboard/learning-goal-card";
import { LearningInsights } from "@/features/dashboard/learning-insights";

export default async function DashboardPage() {
  const user = await requireUser();
  const stats = await getDashboardStats(user.id);
  const cards = [
    {
      label: "総回答数",
      value: `${stats.totalAnswers}`,
      unit: "問",
      icon: BookOpen,
    },
    {
      label: "正解数",
      value: `${stats.correctAnswers}`,
      unit: "問",
      icon: CheckCircle2,
    },
    {
      label: "正答率",
      value: stats.totalAnswers ? `${stats.accuracyRate}` : "--",
      unit: stats.totalAnswers ? "%" : "未学習",
      icon: Target,
    },
    {
      label: "直近7日",
      value: `${stats.answersLast7Days}`,
      unit: "問",
      icon: BarChart3,
    },
    {
      label: "学習日数",
      value: `${stats.studyDays}`,
      unit: "日",
      icon: CalendarDays,
    },
    {
      label: "連続学習",
      value: `${stats.currentStreak}`,
      unit: "日",
      icon: Flame,
    },
  ];
  return (
    <main className="mx-auto w-full max-w-6xl min-w-0 flex-1 overflow-x-hidden px-4 py-8 sm:px-6 sm:py-12">
      <p className="text-sm font-medium text-sky-700">{user.role}</p>
      <h1 className="mt-2 text-2xl font-bold break-words sm:text-3xl">
        {user.name ?? user.email} さんのダッシュボード
      </h1>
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
      <section
        aria-label="学習統計"
        className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-3"
      >
        {cards.map(({ label, value, unit, icon: Icon }) => (
          <article
            key={label}
            className="min-w-0 rounded-xl border bg-white p-4 shadow-sm sm:p-5"
          >
            <div className="flex items-center gap-2 text-xs text-gray-600 sm:text-sm">
              <Icon className="size-4 shrink-0 text-sky-700" />
              <span>{label}</span>
            </div>
            <p className="mt-3 min-w-0">
              <span className="text-2xl font-bold break-all sm:text-3xl">
                {value}
              </span>
              <span className="ml-1 text-xs text-gray-600 sm:text-sm">
                {unit}
              </span>
            </p>
          </article>
        ))}
      </section>
      <section className="mt-8" aria-labelledby="next-learning">
        <div className="flex items-center gap-2">
          <Target className="size-5 text-blue-700" />
          <h2 id="next-learning" className="text-xl font-bold">
            次におすすめの学習
          </h2>
        </div>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          学習履歴・模試・苦手カテゴリから、サーバー側で再現可能なルールにより提案しています。
        </p>
        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {stats.certificationInsights.map((insight) => (
            <article
              key={insight.id}
              className="flex min-w-0 flex-col rounded-2xl border bg-white p-5 shadow-sm"
            >
              <h3 className="font-bold break-words">{insight.name}</h3>
              <div className="mt-4 flex items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-slate-500">
                    学習準備度
                  </p>
                  <p className="mt-1 text-3xl font-bold text-blue-800">
                    {insight.readiness.score}
                    <span className="text-sm"> / 100</span>
                  </p>
                </div>
                <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-900">
                  {insight.readiness.label}
                </span>
              </div>
              <p className="mt-3 text-xs text-slate-500">
                信頼度:{" "}
                {insight.readiness.confidence === "LOW"
                  ? "低（回答数が少ない）"
                  : insight.readiness.confidence === "MEDIUM"
                    ? "中"
                    : "高"}
              </p>
              <p className="mt-3 flex-1 text-sm leading-6 text-slate-700">
                {insight.recommendation.reason}
              </p>
              <Link
                href={insight.recommendation.href}
                className="mt-4 inline-flex min-h-11 items-center justify-center rounded-lg bg-blue-700 px-4 text-sm font-bold text-white hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
              >
                {insight.recommendation.action}
              </Link>
            </article>
          ))}
        </div>
        <p className="mt-3 text-xs leading-5 text-slate-500">
          準備度は合格を保証するものではなく、学習計画の参考値です。
        </p>
      </section>
      <LearningInsights
        certifications={stats.certificationInsights}
        calendar={stats.calendar}
        defaultCertificationId={stats.lastStudiedCertificationId}
      />
      <div className="mt-8 grid min-w-0 gap-6 lg:grid-cols-2">
        <section className="min-w-0">
          <div className="flex items-center gap-2">
            <AlertTriangle className="size-5 text-amber-700" />
            <h2 className="text-lg font-semibold">苦手カテゴリ</h2>
          </div>
          {stats.weakCategories.length ? (
            <div className="mt-3 space-y-3">
              {stats.weakCategories.map((category) => (
                <article
                  key={category.categoryId}
                  className="min-w-0 rounded-xl border border-amber-200 bg-amber-50 p-4"
                >
                  <p className="font-semibold break-words">{category.name}</p>
                  <p className="text-muted-foreground mt-1 text-xs break-words">
                    {category.certificationName}
                  </p>
                  <p className="mt-3 text-sm">
                    <span className="font-semibold">
                      正答率 {category.accuracyRate}%
                    </span>
                    ・{category.answerCount}回答
                  </p>
                </article>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground mt-3 rounded-xl border border-dashed p-5 text-sm">
              回答数5件以上・正答率70%未満のカテゴリはありません。
            </p>
          )}
        </section>
        <section className="min-w-0">
          <h2 className="text-lg font-semibold">カテゴリ別正答率</h2>
          {stats.categoryStats.length ? (
            <div className="mt-3 space-y-3">
              {stats.categoryStats.map((category) => (
                <article
                  key={category.categoryId}
                  className="min-w-0 rounded-xl border bg-white p-4"
                >
                  <div className="flex min-w-0 items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold break-words">
                        {category.name}
                      </p>
                      <p className="text-muted-foreground mt-1 text-xs break-words">
                        {category.certificationName}
                      </p>
                    </div>
                    <span className="shrink-0 font-bold">
                      {category.accuracyRate}%
                    </span>
                  </div>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-gray-100">
                    <div
                      className="h-full rounded-full bg-sky-600"
                      style={{ width: `${category.accuracyRate}%` }}
                    />
                  </div>
                  <p className="text-muted-foreground mt-2 text-xs">
                    {category.correctCount} / {category.answerCount} 正解
                  </p>
                </article>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground mt-3 rounded-xl border border-dashed p-5 text-sm">
              カテゴリ別の学習データはまだありません。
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
