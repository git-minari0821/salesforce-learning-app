"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

type Category = { id: string; name: string; questionCount: number };

export function PracticeSetupForm({
  certificationId,
  categories,
  initialCategoryId,
  initialTarget = "ALL",
}: {
  certificationId: string;
  categories: Category[];
  initialCategoryId?: string;
  initialTarget?: "ALL" | "UNANSWERED" | "INCORRECT" | "FAVORITE";
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(undefined);
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/practice/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        certificationId,
        categoryIds: form.getAll("categoryIds"),
        target: form.get("target"),
        order: form.get("order"),
        count: Number(form.get("count")),
      }),
    });
    const result = await response.json();
    if (!response.ok) {
      setError(result.error?.message ?? "セッションを作成できませんでした。");
      setPending(false);
      return;
    }
    router.push(result.firstQuestionUrl, { scroll: true });
  }

  return (
    <form onSubmit={submit} className="mt-8 space-y-8">
      <fieldset>
        <legend className="font-semibold">カテゴリ</legend>
        <p className="text-muted-foreground mt-1 text-sm">
          未選択の場合は全カテゴリが対象です。
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {categories.map((category) => (
            <label
              key={category.id}
              className="flex cursor-pointer items-center gap-3 rounded-lg border p-4"
            >
              <input
                type="checkbox"
                name="categoryIds"
                value={category.id}
                defaultChecked={category.id === initialCategoryId}
                className="size-4"
              />
              <span className="flex-1">{category.name}</span>
              <span className="text-muted-foreground text-sm">
                {category.questionCount}問
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="font-semibold">出題対象</legend>
        <div className="mt-3 flex flex-wrap gap-5">
          {[
            ["ALL", "すべて"],
            ["UNANSWERED", "未回答"],
            ["INCORRECT", "間違えた問題"],
            ["FAVORITE", "お気に入り"],
          ].map(([value, label]) => (
            <label key={value} className="flex items-center gap-2">
              <input
                type="radio"
                name="target"
                value={value}
                defaultChecked={value === initialTarget}
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor="count" className="font-semibold">
          出題数
        </label>
        <select
          id="count"
          name="count"
          defaultValue="10"
          className="mt-3 block h-10 w-full max-w-xs rounded-lg border bg-white px-3"
        >
          {[
            [5, "5問"],
            [10, "10問"],
            [20, "20問"],
            [30, "30問"],
            [50, "50問"],
            [100, "対象全件（最大100問）"],
          ].map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <fieldset>
        <legend className="font-semibold">出題順</legend>
        <div className="mt-3 flex gap-5">
          <label className="flex items-center gap-2">
            <input type="radio" name="order" value="RANDOM" defaultChecked />
            ランダム
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" name="order" value="SEQUENTIAL" />
            登録順
          </label>
        </div>
      </fieldset>
      {error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </p>
      )}
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "作成中…" : "演習を開始"}
      </Button>
    </form>
  );
}
