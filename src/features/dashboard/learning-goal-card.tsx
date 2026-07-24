"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

export function LearningGoalCard({
  initial,
  today,
  currentStreak,
  longestStreak,
}: {
  initial: {
    enabled: boolean;
    dailyQuestionTarget: number;
    dailyMinutesTarget: number | null;
  };
  today: { answers: number; correct: number; minutes: number };
  currentStreak: number;
  longestStreak: number;
}) {
  const toast = useToast();
  const [goal, setGoal] = useState(initial);
  const [editing, setEditing] = useState(false);
  const percent = goal.enabled
    ? Math.min(
        100,
        Math.round((today.answers / goal.dailyQuestionTarget) * 100),
      )
    : 0;
  const remaining = Math.max(0, goal.dailyQuestionTarget - today.answers);
  async function save() {
    const response = await fetch("/api/learning-goal", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(goal),
    });
    if (!response.ok) return toast("目標を保存できませんでした。", "error");
    setEditing(false);
    toast("学習目標を保存しました。");
  }
  return (
    <section
      className="rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-white p-5 shadow-sm"
      aria-labelledby="today-learning"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-bold text-blue-700">TODAY</p>
          <h2 id="today-learning" className="mt-1 text-2xl font-bold">
            今日の学習
          </h2>
        </div>
        <Button
          variant="outline"
          className="min-h-11"
          onClick={() => setEditing(!editing)}
        >
          目標設定
        </Button>
      </div>
      {goal.enabled && percent >= 100 && (
        <p
          className="mt-5 rounded-xl bg-emerald-100 px-4 py-3 font-bold text-emerald-900"
          role="status"
        >
          🎉 今日の目標達成！
        </p>
      )}
      <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div>
          <dt className="text-xs text-slate-500">回答</dt>
          <dd className="text-2xl font-bold">{today.answers}問</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">正解</dt>
          <dd className="text-2xl font-bold">{today.correct}問</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">正答率</dt>
          <dd className="text-2xl font-bold">
            {today.answers
              ? Math.round((today.correct / today.answers) * 100)
              : 0}
            %
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">学習時間</dt>
          <dd className="text-2xl font-bold">
            {today.minutes}分<span className="text-xs">（推定）</span>
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">連続 / 最長</dt>
          <dd className="text-2xl font-bold">
            {currentStreak}
            <span className="text-xs">日 / {longestStreak}日</span>
          </dd>
        </div>
      </dl>
      {goal.enabled && (
        <div className="mt-5">
          <div className="flex justify-between text-sm font-semibold">
            <span>
              {today.answers} / {goal.dailyQuestionTarget}問
            </span>
            <span>達成率 {percent}%</span>
          </div>
          <div
            className="mt-3 grid grid-cols-8 gap-1"
            role="progressbar"
            aria-label={`今日の学習目標 ${percent}%達成`}
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            {Array.from({ length: 8 }, (_, index) => (
              <span
                key={index}
                className={`h-3 rounded-sm ${
                  index < Math.ceil((percent / 100) * 8)
                    ? "bg-blue-700"
                    : "bg-slate-200"
                }`}
              />
            ))}
          </div>
          <p className="mt-2 text-sm text-slate-600">
            {remaining > 0 ? `残り${remaining}問` : "目標を達成しました"}
          </p>
        </div>
      )}
      {editing && (
        <div className="mt-5 grid gap-3 rounded-xl border bg-white p-4 sm:grid-cols-3">
          <label className="flex min-h-11 items-center gap-2">
            <input
              type="checkbox"
              checked={goal.enabled}
              onChange={(e) => setGoal({ ...goal, enabled: e.target.checked })}
            />
            目標を使用
          </label>
          <label className="text-sm font-semibold">
            問題数
            <input
              type="number"
              min={1}
              max={500}
              className="mt-1 min-h-11 w-full rounded-lg border px-3"
              value={goal.dailyQuestionTarget}
              onChange={(e) =>
                setGoal({
                  ...goal,
                  dailyQuestionTarget: Number(e.target.value),
                })
              }
            />
          </label>
          <label className="text-sm font-semibold">
            時間（分）
            <input
              type="number"
              min={1}
              max={1440}
              className="mt-1 min-h-11 w-full rounded-lg border px-3"
              value={goal.dailyMinutesTarget ?? ""}
              onChange={(e) =>
                setGoal({
                  ...goal,
                  dailyMinutesTarget: e.target.value
                    ? Number(e.target.value)
                    : null,
                })
              }
            />
          </label>
          <Button className="min-h-11 sm:col-span-3" onClick={save}>
            保存
          </Button>
        </div>
      )}
    </section>
  );
}
