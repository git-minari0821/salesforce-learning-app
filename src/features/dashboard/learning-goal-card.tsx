"use client";

import { useState } from "react";
import { CheckCircle2, Clock3, Flame, Target } from "lucide-react";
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
      className="rounded-3xl border border-blue-100 bg-gradient-to-br from-blue-50 via-white to-sky-50 p-5 shadow-sm sm:p-7"
      aria-labelledby="today-learning"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] text-blue-700">
            TODAY
          </p>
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
          ✅ 今日の目標達成！
        </p>
      )}
      <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-500">今日の目標</p>
          <p className="mt-1 text-3xl font-black tracking-tight">
            {today.answers}
            <span className="mx-1 text-base font-medium text-slate-400">/</span>
            <span className="text-xl">{goal.dailyQuestionTarget}問</span>
          </p>
        </div>
        <div className="rounded-full bg-white px-4 py-2 text-sm font-bold text-blue-800 shadow-sm ring-1 ring-blue-100">
          達成率 {percent}%
        </div>
      </div>
      {goal.enabled && (
        <div className="mt-5">
          <div
            className="h-3 overflow-hidden rounded-full bg-slate-200"
            role="progressbar"
            aria-label={`今日の学習目標 ${percent}%達成`}
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <span
              className="block h-full rounded-full bg-gradient-to-r from-blue-700 to-sky-400 transition-[width]"
              style={{ width: `${percent}%` }}
            />
          </div>
          <p className="mt-2 text-right text-sm font-semibold text-slate-600">
            {remaining > 0 ? `残り${remaining}問` : "目標を達成しました"}
          </p>
        </div>
      )}
      <dl className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          {
            label: "学習時間",
            value: `${today.minutes}分`,
            note: "推定",
            icon: Clock3,
          },
          {
            label: "正答率",
            value: `${
              today.answers
                ? Math.round((today.correct / today.answers) * 100)
                : 0
            }%`,
            note: `${today.correct}問正解`,
            icon: Target,
          },
          {
            label: "連続学習",
            value: `${currentStreak}日`,
            note: "継続中",
            icon: Flame,
          },
          {
            label: "最長記録",
            value: `${longestStreak}日`,
            note: "自己ベスト",
            icon: CheckCircle2,
          },
        ].map(({ label, value, note, icon: Icon }) => (
          <div key={label} className="rounded-2xl bg-white/80 p-4 shadow-sm">
            <dt className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Icon className="size-4 text-blue-700" />
              {label}
            </dt>
            <dd className="mt-2 text-xl font-bold">
              {value}
              <span className="ml-2 text-xs font-normal text-slate-400">
                {note}
              </span>
            </dd>
          </div>
        ))}
      </dl>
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
