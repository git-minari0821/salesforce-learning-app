"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  Info,
  Sparkles,
  Target,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type CertificationInsight = {
  id: string;
  name: string;
  examReadyScore: number;
  recommendation: { reason: string; href: string; action: string };
  masteryCounts: {
    mastered: number;
    learning: number;
    reviewRequired: number;
    unlearned: number;
  };
  categoryAccuracy: {
    id: string;
    name: string;
    accuracy: number;
    answers: number;
    mastered: number;
    reviewRequired: number;
    unlearned: number;
    heatmap: { level: string; label: string };
  }[];
};

type CalendarDay = {
  date: string;
  answers: number;
  correct: number;
  sessions: number;
  reviewSessions: number;
  mockExams: number;
  minutes: number;
  certifications: number;
};

const shortName = (name: string) =>
  name
    .replace("Salesforce Certified ", "")
    .replace("Salesforce 認定 ", "")
    .replace("Platform ", "");

function statusFor(accuracy: number, answers: number) {
  if (answers < 5)
    return {
      label: "データ不足",
      icon: "⚪",
      badge: "bg-slate-100 text-slate-700",
      bar: "bg-slate-300",
    };
  if (accuracy >= 90)
    return {
      label: "良好",
      icon: "🟢",
      badge: "bg-emerald-100 text-emerald-800",
      bar: "bg-emerald-500",
    };
  if (accuracy >= 70)
    return {
      label: "要復習",
      icon: "🟡",
      badge: "bg-amber-100 text-amber-900",
      bar: "bg-amber-500",
    };
  return {
    label: "苦手",
    icon: "🔴",
    badge: "bg-red-100 text-red-800",
    bar: "bg-red-500",
  };
}

function ReadyRing({ score }: { score: number }) {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - score / 100);
  return (
    <div
      className="relative size-36 shrink-0"
      aria-label={`試験Ready ${score}%`}
    >
      <svg viewBox="0 0 120 120" className="-rotate-90" aria-hidden="true">
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke="#e2e8f0"
          strokeWidth="10"
        />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke="url(#ready-gradient)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
        <defs>
          <linearGradient id="ready-gradient">
            <stop offset="0%" stopColor="#2563eb" />
            <stop offset="100%" stopColor="#38bdf8" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-black tracking-tight">{score}%</span>
        <span className="text-xs font-bold text-slate-500">試験Ready</span>
      </div>
    </div>
  );
}

export function LearningInsights({
  certifications,
  calendar,
  defaultCertificationId,
}: {
  certifications: CertificationInsight[];
  calendar: CalendarDay[];
  defaultCertificationId: string;
}) {
  const [certificationId, setCertificationId] = useState(
    defaultCertificationId,
  );
  const [days, setDays] = useState(84);
  const [selectedDay, setSelectedDay] = useState<CalendarDay>();
  const [showLegend, setShowLegend] = useState(false);
  const certification =
    certifications.find(({ id }) => id === certificationId) ??
    certifications[0];
  const visibleDays = useMemo(() => calendar.slice(-days), [calendar, days]);
  const totalQuestions = Object.values(certification.masteryCounts).reduce(
    (sum, count) => sum + count,
    0,
  );
  const readyLabel =
    certification.examReadyScore >= 90
      ? "試験Ready"
      : certification.examReadyScore >= 80
        ? "あと少し"
        : "学習推奨";
  const pointsToReady = Math.max(0, 90 - certification.examReadyScore);
  const recommendedCategory = [...certification.categoryAccuracy].sort(
    (a, b) => {
      if (a.answers < 5 && b.answers >= 5) return -1;
      if (a.answers >= 5 && b.answers < 5) return 1;
      return a.accuracy - b.accuracy || b.unlearned - a.unlearned;
    },
  )[0];

  return (
    <>
      <section className="mt-10" aria-labelledby="learning-focus">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold tracking-[0.16em] text-blue-700 uppercase">
              Learning focus
            </p>
            <h2 id="learning-focus" className="mt-1 text-2xl font-bold">
              今日の学習フォーカス
            </h2>
          </div>
          <div
            className="flex max-w-full gap-1 rounded-xl bg-slate-100 p-1"
            role="tablist"
            aria-label="資格切替"
          >
            {certifications.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={certification.id === item.id}
                onClick={() => setCertificationId(item.id)}
                className={cn(
                  "min-h-11 min-w-0 rounded-lg px-3 text-xs font-bold break-words focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 sm:text-sm",
                  certification.id === item.id
                    ? "bg-white text-blue-800 shadow-sm"
                    : "text-slate-600 hover:bg-white/70",
                )}
              >
                {shortName(item.name)}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
          <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center gap-2">
              <Target className="size-5 text-blue-700" />
              <h3 className="font-bold">試験Readyスコア</h3>
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-800">
                {readyLabel}
              </span>
            </div>
            <div className="mt-5 grid items-center gap-6 sm:grid-cols-[9rem_1fr]">
              <ReadyRing score={certification.examReadyScore} />
              <div>
                <dl className="grid grid-cols-2 gap-3">
                  {[
                    [
                      "定着",
                      certification.masteryCounts.mastered,
                      "bg-emerald-500",
                    ],
                    [
                      "学習中",
                      certification.masteryCounts.learning,
                      "bg-blue-500",
                    ],
                    [
                      "要復習",
                      certification.masteryCounts.reviewRequired,
                      "bg-amber-500",
                    ],
                    [
                      "未学習",
                      certification.masteryCounts.unlearned,
                      "bg-slate-300",
                    ],
                  ].map(([label, count, color]) => (
                    <div
                      key={String(label)}
                      className="rounded-xl bg-slate-50 p-3"
                    >
                      <dt className="flex items-center gap-2 text-xs text-slate-500">
                        <span className={`size-2 rounded-full ${color}`} />
                        {label}
                      </dt>
                      <dd className="mt-1 font-bold">
                        {count}問
                        <span className="ml-1 text-xs font-normal text-slate-500">
                          (
                          {totalQuestions
                            ? Math.round((Number(count) / totalQuestions) * 100)
                            : 0}
                          %)
                        </span>
                      </dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-4 rounded-xl bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-900">
                  {pointsToReady === 0
                    ? "学習の定着が進んでいます。模試で仕上げましょう。"
                    : `90%まであと${pointsToReady}ポイント。要復習と未学習を優先しましょう。`}
                </p>
              </div>
            </div>
          </article>

          {recommendedCategory && (
            <article className="flex flex-col rounded-3xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-5 shadow-sm sm:p-6">
              <div className="flex items-center gap-2 text-amber-800">
                <Sparkles className="size-5" />
                <h3 className="font-bold">次に学習すべきカテゴリ</h3>
              </div>
              <p className="mt-5 text-xl font-bold break-words">
                {recommendedCategory.name}
              </p>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-white/80 p-3">
                  <p className="text-xs text-slate-500">正答率</p>
                  <p className="mt-1 text-2xl font-bold">
                    {Math.round(recommendedCategory.accuracy)}%
                  </p>
                </div>
                <div className="rounded-xl bg-white/80 p-3">
                  <p className="text-xs text-slate-500">未学習</p>
                  <p className="mt-1 text-2xl font-bold">
                    {recommendedCategory.unlearned}問
                  </p>
                </div>
              </div>
              <p className="mt-4 flex-1 text-sm leading-6 text-slate-600">
                正答率と未学習数から、今もっとも伸びしろが大きいカテゴリです。
              </p>
              <Link
                href={`/practice/setup?certificationId=${certification.id}&categoryId=${recommendedCategory.id}&target=INCORRECT&count=10`}
                className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 text-sm font-bold text-white hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
              >
                復習する
                <ArrowRight className="size-4" />
              </Link>
            </article>
          )}
        </div>
      </section>

      <section
        className="mt-10 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
        aria-labelledby="compact-heatmap"
      >
        <div className="flex items-center gap-2">
          <BarChart3 className="size-5 text-blue-700" />
          <h2 id="compact-heatmap" className="text-xl font-bold">
            カテゴリ別ヒートマップ
          </h2>
        </div>
        <p className="mt-2 text-sm text-slate-500">
          カテゴリを選ぶと、その分野の演習を開始できます。
        </p>
        <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200">
          <div className="hidden grid-cols-[minmax(12rem,1fr)_6rem_5rem_5rem_5rem_7rem] gap-3 bg-slate-50 px-4 py-3 text-xs font-bold text-slate-500 md:grid">
            <span>カテゴリ</span>
            <span>正答率</span>
            <span>回答数</span>
            <span>定着</span>
            <span>要復習</span>
            <span>状態</span>
          </div>
          {certification.categoryAccuracy.map((category) => {
            const status = statusFor(category.accuracy, category.answers);
            return (
              <Link
                key={category.id}
                href={`/practice/setup?certificationId=${certification.id}&categoryId=${category.id}&count=10`}
                aria-label={`${category.name}、${status.label}、正答率${Math.round(category.accuracy)}%`}
                className="grid min-h-16 gap-3 border-t border-slate-100 px-4 py-4 first:border-t-0 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-700 md:grid-cols-[minmax(12rem,1fr)_6rem_5rem_5rem_5rem_7rem] md:items-center"
              >
                <span className="font-bold break-words">{category.name}</span>
                <span>
                  <span className="font-bold">
                    {Math.round(category.accuracy)}%
                  </span>
                  <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <span
                      className={`block h-full rounded-full ${status.bar}`}
                      style={{ width: `${category.accuracy}%` }}
                    />
                  </span>
                </span>
                <span className="text-sm">
                  <span className="text-slate-400 md:hidden">回答 </span>
                  {category.answers}問
                </span>
                <span className="text-sm">
                  <span className="text-slate-400 md:hidden">定着 </span>
                  {category.mastered}問
                </span>
                <span className="text-sm">
                  <span className="text-slate-400 md:hidden">要復習 </span>
                  {category.reviewRequired}問
                </span>
                <span
                  className={`w-fit rounded-full px-3 py-1 text-xs font-bold ${status.badge}`}
                >
                  {status.icon} {status.label}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section
        className="mt-10 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
        aria-labelledby="contribution-calendar"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <CalendarDays className="size-5 text-blue-700" />
              <h2 id="contribution-calendar" className="text-xl font-bold">
                学習カレンダー
              </h2>
            </div>
            <p className="mt-2 text-sm text-slate-500">
              色が濃いほど、その日の学習量が多いことを示します。
            </p>
          </div>
          <div className="grid grid-cols-4 gap-1 rounded-xl bg-slate-100 p-1">
            {[
              [30, "1か月"],
              [84, "3か月"],
              [168, "6か月"],
              [365, "1年"],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setDays(Number(value))}
                className={cn(
                  "min-h-11 rounded-lg px-2 text-xs font-bold sm:px-3",
                  days === value
                    ? "bg-blue-700 text-white shadow-sm"
                    : "text-slate-600 hover:bg-white",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-5 grid grid-cols-7 gap-1.5 sm:grid-cols-14 md:grid-cols-21">
          {visibleDays.map((day) => {
            const tone =
              day.answers === 0
                ? "bg-slate-100 hover:bg-slate-200"
                : day.answers < 10
                  ? "bg-sky-200 hover:bg-sky-300"
                  : day.answers < 30
                    ? "bg-sky-400 hover:bg-sky-500"
                    : day.answers < 60
                      ? "bg-blue-600 hover:bg-blue-700"
                      : "bg-blue-900 hover:bg-blue-950";
            return (
              <button
                key={day.date}
                type="button"
                onClick={() => setSelectedDay(day)}
                aria-label={`${day.date}、${day.answers}回答`}
                className={`aspect-square min-h-6 rounded-md transition ${tone} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700`}
              />
            );
          })}
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>少ない</span>
            {[
              "bg-slate-100",
              "bg-sky-200",
              "bg-sky-400",
              "bg-blue-600",
              "bg-blue-900",
            ].map((tone) => (
              <span key={tone} className={`size-4 rounded ${tone}`} />
            ))}
            <span>多い</span>
          </div>
          <button
            type="button"
            onClick={() => setShowLegend(!showLegend)}
            className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-blue-700 hover:underline"
          >
            カレンダーの見方
            <Info className="size-4" />
          </button>
        </div>
        {showLegend && (
          <p className="rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-600">
            未学習、1〜9問、10〜29問、30〜59問、60問以上の5段階です。セルを選ぶと、その日の学習詳細を確認できます。
          </p>
        )}
      </section>

      {selectedDay && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/40 p-4 backdrop-blur-sm sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="day-detail-title"
          onClick={() => setSelectedDay(undefined)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-xl bg-blue-50">
                <CalendarDays className="size-5 text-blue-700" />
              </span>
              <div>
                <p className="text-xs font-bold text-blue-700">DAILY DETAIL</p>
                <h2 id="day-detail-title" className="font-bold">
                  {selectedDay.date}
                </h2>
              </div>
            </div>
            <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
              {[
                ["回答数", `${selectedDay.answers}問`],
                ["正解数", `${selectedDay.correct}問`],
                [
                  "正答率",
                  `${
                    selectedDay.answers
                      ? Math.round(
                          (selectedDay.correct / selectedDay.answers) * 100,
                        )
                      : 0
                  }%`,
                ],
                ["学習時間", `${selectedDay.minutes}分（推定）`],
                ["学習資格", `${selectedDay.certifications}資格`],
                ["復習回数", `${selectedDay.reviewSessions}回`],
                [
                  "模試",
                  selectedDay.mockExams ? `${selectedDay.mockExams}回` : "なし",
                ],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs text-slate-500">{label}</dt>
                  <dd className="mt-1 font-bold">{value}</dd>
                </div>
              ))}
            </dl>
            <Button
              className="mt-6 min-h-11 w-full"
              onClick={() => setSelectedDay(undefined)}
            >
              閉じる
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
