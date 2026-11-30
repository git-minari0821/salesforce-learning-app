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
import { cn } from "@/lib/utils";

type CertificationInsight = {
  id: string;
  name: string;
  vendorName: string;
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

/**
 * 資格切替ドロップダウンの選択肢。ベンダーごとの optgroup にまとめ、元の並び順を保つ。
 * 公開資格が増えてタブが折り返していたため、タブからドロップダウンに置き換えた。
 */
export function groupCertificationOptions<
  T extends { id: string; name: string; vendorName: string },
>(certifications: T[]) {
  const groups: {
    vendorName: string;
    options: { id: string; label: string }[];
  }[] = [];
  for (const item of certifications) {
    let group = groups.find(({ vendorName }) => vendorName === item.vendorName);
    if (!group) {
      group = { vendorName: item.vendorName, options: [] };
      groups.push(group);
    }
    group.options.push({ id: item.id, label: shortName(item.name) });
  }
  return groups;
}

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

const weekdayLabels = ["月", "火", "水", "木", "金", "土", "日"];

function parseCalendarDate(value: string) {
  return new Date(`${value}T00:00:00+09:00`);
}

function mondayKey(value: string) {
  const date = parseCalendarDate(value);
  const offset = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - offset);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function dayColumn(value: string) {
  return (parseCalendarDate(value).getDay() + 6) % 7;
}

function formatMinutes(minutes: number) {
  if (minutes < 60) return `${minutes}分`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours}時間${rest}分` : `${hours}時間`;
}

function formatDayLabel(value: string) {
  return new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
  }).format(parseCalendarDate(value));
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
  const [hoveredDay, setHoveredDay] = useState<CalendarDay>();
  const certification =
    certifications.find(({ id }) => id === certificationId) ??
    certifications[0];
  const visibleDays = useMemo(() => calendar.slice(-days), [calendar, days]);
  const todayKey = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const today = calendar.find(({ date }) => date === todayKey);
  const activeDay = selectedDay ?? hoveredDay ?? today ?? visibleDays.at(-1);
  const calendarWeeks = useMemo(() => {
    const grouped = new Map<string, (CalendarDay | undefined)[]>();
    for (const day of visibleDays) {
      const key = mondayKey(day.date);
      const week = grouped.get(key) ?? Array<CalendarDay | undefined>(7);
      week[dayColumn(day.date)] = day;
      grouped.set(key, week);
    }
    return [...grouped.entries()].map(([start, week]) => ({ start, week }));
  }, [visibleDays]);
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
          <label className="block w-full min-w-0 sm:w-80">
            <span className="mb-1 block text-xs font-bold text-slate-600">
              表示する資格
            </span>
            <select
              value={certification.id}
              onChange={(event) => setCertificationId(event.target.value)}
              className="h-11 w-full min-w-0 truncate rounded-xl border border-slate-200 bg-white px-3 text-sm font-bold text-slate-800 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              {groupCertificationOptions(certifications).map((group) => (
                <optgroup key={group.vendorName} label={group.vendorName}>
                  {group.options.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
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
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <CalendarDays className="size-5 text-blue-700" />
              <h2 id="contribution-calendar" className="text-xl font-bold">
                学習カレンダー
              </h2>
            </div>
            <p className="mt-2 text-sm text-slate-500">
              曜日と日付を確認しながら、毎日の積み重ねを振り返れます。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {today && (
              <div className="rounded-2xl border border-blue-100 bg-blue-50 px-4 py-3 text-right">
                <p className="text-xs font-bold text-blue-700">今日</p>
                <p className="mt-1 text-sm font-black text-slate-900">
                  {today.answers}問
                  <span className="mx-2 text-slate-300">/</span>
                  {today.answers
                    ? Math.round((today.correct / today.answers) * 100)
                    : 0}
                  %<span className="mx-2 text-slate-300">/</span>
                  {formatMinutes(today.minutes)}
                </p>
              </div>
            )}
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
        </div>

        {activeDay && (
          <div
            className="mt-5 grid gap-3 rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 to-white p-4 sm:grid-cols-[minmax(10rem,1.35fr)_repeat(6,minmax(4rem,1fr))]"
            role="status"
            aria-live="polite"
          >
            <div>
              <p className="text-xs font-bold text-blue-700">
                {activeDay.date === todayKey ? "今日の学習" : "学習詳細"}
              </p>
              <p className="mt-1 font-bold">{formatDayLabel(activeDay.date)}</p>
              {activeDay.answers === 0 && (
                <p className="mt-1 text-xs font-semibold text-slate-500">
                  学習なし
                </p>
              )}
            </div>
            {[
              ["回答", `${activeDay.answers}問`],
              ["正解", `${activeDay.correct}問`],
              [
                "正答率",
                `${
                  activeDay.answers
                    ? Math.round((activeDay.correct / activeDay.answers) * 100)
                    : 0
                }%`,
              ],
              ["時間", formatMinutes(activeDay.minutes)],
              ["資格", `${activeDay.certifications}資格`],
              ["復習", `${activeDay.reviewSessions}回`],
            ].map(([label, value]) => (
              <div key={label}>
                <p className="text-xs text-slate-500">{label}</p>
                <p className="mt-1 text-sm font-bold">{value}</p>
              </div>
            ))}
            <div className="sm:col-start-7">
              <p className="text-xs text-slate-500">模試</p>
              <p className="mt-1 text-sm font-bold">
                {activeDay.mockExams ? `🏆 ${activeDay.mockExams}回` : "なし"}
              </p>
            </div>
          </div>
        )}

        <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50/60 p-2 sm:p-4">
          <div className="grid grid-cols-[2.5rem_repeat(7,minmax(0,1fr))] gap-1.5 sm:grid-cols-[3.75rem_repeat(7,minmax(0,1fr))] sm:gap-2">
            <span aria-hidden="true" />
            {weekdayLabels.map((label) => (
              <span
                key={label}
                className="pb-1 text-center text-[10px] font-bold text-slate-500 sm:text-xs"
              >
                {label}
              </span>
            ))}
            {calendarWeeks.flatMap(({ start, week }) => [
              <span
                key={`${start}-label`}
                className="flex min-h-10 items-center text-[9px] font-bold text-slate-500 sm:min-h-12 sm:text-xs"
              >
                {new Intl.DateTimeFormat("ja-JP", {
                  timeZone: "Asia/Tokyo",
                  month: "numeric",
                  day: "numeric",
                }).format(parseCalendarDate(start))}
              </span>,
              ...week.map((day, index) => {
                if (!day)
                  return (
                    <span
                      key={`${start}-${index}`}
                      className="min-h-10 rounded-lg border border-transparent sm:min-h-12"
                    />
                  );
                const tone =
                  day.answers === 0
                    ? "bg-slate-100 text-slate-500 hover:bg-slate-200"
                    : day.answers <= 5
                      ? "bg-sky-200 text-sky-950 hover:bg-sky-300"
                      : day.answers <= 15
                        ? "bg-sky-400 text-sky-950 hover:bg-sky-500"
                        : day.answers < 30
                          ? "bg-blue-600 text-white hover:bg-blue-700"
                          : "bg-blue-900 text-white hover:bg-blue-950";
                const isToday = day.date === todayKey;
                const tooltip =
                  day.answers === 0
                    ? `${formatDayLabel(day.date)}：学習なし`
                    : `${formatDayLabel(day.date)}：${day.answers}問回答、${day.correct}問正解`;
                return (
                  <button
                    key={day.date}
                    type="button"
                    title={tooltip}
                    onMouseEnter={() => setHoveredDay(day)}
                    onMouseLeave={() => setHoveredDay(undefined)}
                    onFocus={() => setHoveredDay(day)}
                    onBlur={() => setHoveredDay(undefined)}
                    onClick={() =>
                      setSelectedDay((current) =>
                        current?.date === day.date ? undefined : day,
                      )
                    }
                    aria-label={`${tooltip}${isToday ? "、今日" : ""}${day.mockExams ? `、模試${day.mockExams}回` : ""}`}
                    aria-pressed={selectedDay?.date === day.date}
                    className={cn(
                      "relative min-h-10 rounded-lg p-1 text-left transition duration-150 hover:z-10 hover:scale-105 hover:shadow-md focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 sm:min-h-12 sm:p-1.5",
                      tone,
                      isToday &&
                        "ring-2 ring-blue-700 ring-offset-2 ring-offset-slate-50",
                    )}
                  >
                    <span className="text-[9px] font-black sm:text-xs">
                      {Number(day.date.slice(-2))}
                    </span>
                    {isToday && (
                      <span className="absolute right-0.5 bottom-0.5 rounded bg-white/90 px-1 text-[7px] font-black text-blue-800 sm:text-[9px]">
                        今日
                      </span>
                    )}
                    {day.mockExams > 0 && (
                      <span
                        className="absolute top-0.5 right-0.5 text-[9px] sm:text-xs"
                        aria-hidden="true"
                      >
                        🏆
                      </span>
                    )}
                  </button>
                );
              }),
            ])}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div
            className="grid w-full grid-cols-2 gap-2 text-[10px] text-slate-600 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:text-xs"
            aria-label="学習量の凡例"
          >
            {[
              ["0問", "bg-slate-100"],
              ["1〜5問", "bg-sky-200"],
              ["6〜15問", "bg-sky-400"],
              ["16〜30問", "bg-blue-600"],
              ["30問以上", "bg-blue-900"],
            ].map(([label, tone]) => (
              <span key={label} className="flex items-center gap-1.5">
                <span className={`size-4 shrink-0 rounded ${tone}`} />
                {label}
              </span>
            ))}
          </div>
          <span className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-blue-700">
            カレンダーの見方
            <Info className="size-4" />
          </span>
        </div>
      </section>
    </>
  );
}
