"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Circle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FavoriteButton } from "@/features/favorites/favorite-button";
import { cn } from "@/lib/utils";

type Item = { id: string; text: string; categoryName: string; detail?: string };

export function ReviewSessionForm({
  certificationId,
  target,
  items,
  showFavoriteButton = false,
}: {
  certificationId: string;
  target: "INCORRECT" | "FAVORITE";
  items: Item[];
  showFavoriteButton?: boolean;
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>([]);
  const [masteryMode, setMasteryMode] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  function toggle(id: string) {
    setSelected((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  }
  async function start() {
    setPending(true);
    setError(undefined);
    const response = await fetch("/api/practice/review-sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        certificationId,
        questionIds: selected,
        target,
        masteryMode,
      }),
    });
    const body = await response.json();
    if (!response.ok) {
      setError(body.error?.message ?? "復習セッションを作成できませんでした。");
      setPending(false);
      return;
    }
    router.push(body.firstQuestionUrl, { scroll: true });
  }
  return (
    <div>
      <label className="mb-4 flex min-h-11 items-center gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 text-sm font-semibold">
        <input
          type="checkbox"
          checked={masteryMode}
          onChange={(event) => setMasteryMode(event.target.checked)}
        />
        正解するまで復習
      </label>
      <div className="space-y-3">
        {items.map((item) => {
          const checked = selected.includes(item.id);
          return (
            <article
              key={item.id}
              className="min-w-0 rounded-xl border bg-white p-3 sm:p-4"
            >
              <label
                className={cn(
                  "flex min-h-16 w-full min-w-0 cursor-pointer items-start gap-3 rounded-lg border-2 p-3 transition focus-within:ring-3 focus-within:ring-sky-200",
                  checked
                    ? "border-sky-600 bg-sky-50"
                    : "border-transparent hover:border-sky-200",
                )}
              >
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={checked}
                  onChange={() => toggle(item.id)}
                />
                <span
                  className={cn(
                    "mt-0.5 flex size-6 shrink-0 items-center justify-center",
                    checked
                      ? "rounded-md bg-sky-700 text-white"
                      : "text-gray-400",
                  )}
                  aria-hidden="true"
                >
                  {checked ? (
                    <Check className="size-4" />
                  ) : (
                    <Circle className="size-6" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm leading-6 font-medium break-words sm:text-base">
                    {item.text}
                  </span>
                  <span className="text-muted-foreground mt-2 block text-xs break-words">
                    {item.categoryName}
                    {item.detail ? `・${item.detail}` : ""}
                  </span>
                </span>
              </label>
              {showFavoriteButton && (
                <div className="mt-2 flex justify-end">
                  <FavoriteButton
                    questionId={item.id}
                    initialFavorite
                    onRemoved={() => router.refresh()}
                  />
                </div>
              )}
            </article>
          );
        })}
      </div>
      {error && (
        <p
          role="alert"
          className="mt-4 rounded-lg bg-red-50 p-4 text-sm text-red-800"
        >
          {error}
        </p>
      )}
      <div className="sticky bottom-0 mt-5 border-t bg-white/95 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur">
        <Button
          type="button"
          size="lg"
          className="h-12 w-full sm:w-auto sm:min-w-56"
          disabled={!selected.length || pending}
          onClick={start}
        >
          {pending ? "作成中…" : `選択した${selected.length}問で演習`}
        </Button>
      </div>
    </div>
  );
}
