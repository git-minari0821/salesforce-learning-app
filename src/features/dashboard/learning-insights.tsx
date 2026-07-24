"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type CertificationInsight = {
  id: string;
  name: string;
  examReadyScore: number;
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
    heatmap: { level: string; label: string };
  }[];
};
type CalendarDay = {
  date: string;
  answers: number;
  correct: number;
  sessions: number;
  reviewSessions: number;
  minutes: number;
  certifications: number;
};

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
  const certification =
    certifications.find(({ id }) => id === certificationId) ??
    certifications[0];
  const visibleDays = useMemo(() => calendar.slice(-days), [calendar, days]);
  const readyLabel =
    certification.examReadyScore >= 90
      ? "試験Ready"
      : certification.examReadyScore >= 80
        ? "あと少し"
        : "学習推奨";
  return (
    <>
      <section className="mt-10" aria-labelledby="exam-ready">
        <h2 id="exam-ready" className="text-xl font-bold">
          資格別 試験Ready
        </h2>
        <div
          className="mt-4 flex max-w-full gap-2 overflow-x-auto pb-2"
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
                "min-h-11 shrink-0 rounded-full border px-4 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700",
                certification.id === item.id
                  ? "border-blue-700 bg-blue-700 text-white"
                  : "bg-white hover:bg-blue-50",
              )}
            >
              {item.name.replace("Salesforce Certified ", "")}
            </button>
          ))}
        </div>
        <article className="mt-3 rounded-2xl border bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-blue-700">試験Ready</p>
              <p className="mt-1 text-4xl font-bold">
                {certification.examReadyScore}%
              </p>
            </div>
            <span className="rounded-full bg-blue-50 px-4 py-2 text-sm font-bold text-blue-900">
              {readyLabel}
            </span>
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <dt className="text-xs text-slate-500">定着</dt>
              <dd className="font-bold">
                {certification.masteryCounts.mastered}問
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">学習中</dt>
              <dd className="font-bold">
                {certification.masteryCounts.learning}問
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">要復習</dt>
              <dd className="font-bold">
                {certification.masteryCounts.reviewRequired}問
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">未学習</dt>
              <dd className="font-bold">
                {certification.masteryCounts.unlearned}問
              </dd>
            </div>
          </dl>
        </article>
      </section>

      <section className="mt-10" aria-labelledby="compact-heatmap">
        <h2 id="compact-heatmap" className="text-xl font-bold">
          カテゴリ別ヒートマップ
        </h2>
        <div className="mt-4 overflow-hidden rounded-2xl border bg-white">
          {certification.categoryAccuracy.map((category) => {
            const tone =
              category.answers < 5
                ? "bg-slate-100"
                : category.accuracy >= 90
                  ? "bg-emerald-100"
                  : category.accuracy >= 70
                    ? "bg-amber-100"
                    : "bg-red-100";
            return (
              <Link
                key={category.id}
                href={`/practice/setup?certificationId=${certification.id}&categoryId=${category.id}&count=10`}
                aria-label={`${category.name}、正答率${Math.round(category.accuracy)}%、${category.answers}回答、定着${category.mastered}、要復習${category.reviewRequired}`}
                className="grid min-h-16 gap-2 border-b p-3 last:border-0 hover:bg-blue-50 sm:grid-cols-[minmax(0,1fr)_5rem_6rem_5rem_5rem] sm:items-center"
              >
                <span className="font-semibold break-words">
                  {category.name}
                </span>
                <span
                  className={`w-fit rounded-full px-3 py-1 text-sm font-bold ${tone}`}
                >
                  {Math.round(category.accuracy)}%
                </span>
                <span className="text-sm">{category.answers}回答</span>
                <span className="text-sm">定着 {category.mastered}</span>
                <span className="text-sm">
                  要復習 {category.reviewRequired}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="mt-10" aria-labelledby="contribution-calendar">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="contribution-calendar" className="text-xl font-bold">
              学習カレンダー
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              セルを選ぶと日別詳細を表示します。
            </p>
          </div>
          <div className="flex gap-1">
            {[
              [30, "1か月"],
              [84, "3か月"],
              [168, "6か月"],
              [365, "1年"],
            ].map(([value, label]) => (
              <button
                key={value}
                onClick={() => setDays(Number(value))}
                className={cn(
                  "min-h-11 rounded-lg px-3 text-xs font-bold",
                  days === value ? "bg-blue-700 text-white" : "border bg-white",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-4 grid grid-cols-7 gap-1 rounded-2xl border bg-white p-3 sm:grid-cols-14 md:grid-cols-21">
          {visibleDays.map((day) => {
            const tone =
              day.answers === 0
                ? "bg-slate-100"
                : day.answers < 10
                  ? "bg-sky-200"
                  : day.answers < 30
                    ? "bg-sky-400"
                    : day.answers < 60
                      ? "bg-blue-600"
                      : "bg-blue-900";
            return (
              <button
                key={day.date}
                onClick={() => setSelectedDay(day)}
                aria-label={`${day.date}、${day.answers}回答`}
                className={`aspect-square min-h-5 rounded-sm ${tone} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700`}
              />
            );
          })}
        </div>
        <div className="mt-3 flex items-center justify-end gap-2 text-xs text-slate-600">
          <span>未学習</span>
          {[
            "bg-slate-100",
            "bg-sky-200",
            "bg-sky-400",
            "bg-blue-600",
            "bg-blue-900",
          ].map((tone) => (
            <span key={tone} className={`size-4 rounded-sm ${tone}`} />
          ))}
          <span>非常に多い</span>
        </div>
      </section>
      {selectedDay && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="day-detail-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 id="day-detail-title" className="text-xl font-bold">
              {selectedDay.date}の学習
            </h2>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt>回答数</dt>
                <dd className="font-bold">{selectedDay.answers}問</dd>
              </div>
              <div>
                <dt>正解数</dt>
                <dd className="font-bold">{selectedDay.correct}問</dd>
              </div>
              <div>
                <dt>正答率</dt>
                <dd className="font-bold">
                  {selectedDay.answers
                    ? Math.round(
                        (selectedDay.correct / selectedDay.answers) * 100,
                      )
                    : 0}
                  %
                </dd>
              </div>
              <div>
                <dt>学習時間</dt>
                <dd className="font-bold">{selectedDay.minutes}分（推定）</dd>
              </div>
              <div>
                <dt>学習資格</dt>
                <dd className="font-bold">{selectedDay.certifications}資格</dd>
              </div>
              <div>
                <dt>復習</dt>
                <dd className="font-bold">{selectedDay.reviewSessions}回</dd>
              </div>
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
