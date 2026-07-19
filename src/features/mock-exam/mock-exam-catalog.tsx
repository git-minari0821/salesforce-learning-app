"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Clock3, FileQuestion, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

type CatalogItem = {
  id: string;
  name: string;
  description: string | null;
  examDurationMinutes: number | null;
  examQuestionCount: number | null;
  passingScorePercent: number | null;
  mockExamEnabled: boolean;
  availableQuestionCount: number;
  canStart: boolean;
  unavailableCode: string | null;
};

export function MockExamCatalog({ items }: { items: CatalogItem[] }) {
  const router = useRouter();
  const toast = useToast();
  const [confirming, setConfirming] = useState<CatalogItem>();
  const [pending, setPending] = useState(false);
  async function start() {
    if (!confirming || pending) return;
    setPending(true);
    try {
      const response = await fetch("/api/mock-exams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ certificationId: confirming.id }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "START_FAILED");
      router.push(`/mock-exams/${body.id}`);
    } catch (error) {
      toast(
        error instanceof Error
          ? `模試を開始できませんでした（${error.message}）`
          : "模試を開始できませんでした",
        "error",
      );
      setPending(false);
    }
  }
  return (
    <>
      <div className="grid gap-4 lg:grid-cols-2">
        {items.map((item) => (
          <article
            key={item.id}
            className="min-w-0 rounded-2xl border bg-white p-5 shadow-sm"
          >
            <h2 className="text-lg font-bold break-words">{item.name}</h2>
            <p className="mt-2 text-sm leading-6 text-gray-600">
              {item.description}
            </p>
            <dl className="mt-4 grid grid-cols-3 gap-2 text-center text-sm">
              <div className="rounded-lg bg-gray-50 p-3">
                <FileQuestion className="mx-auto size-4" />
                <dt className="mt-1 text-xs text-gray-600">問題数</dt>
                <dd className="font-semibold">
                  {item.examQuestionCount ?? "未設定"}
                </dd>
              </div>
              <div className="rounded-lg bg-gray-50 p-3">
                <Clock3 className="mx-auto size-4" />
                <dt className="mt-1 text-xs text-gray-600">制限時間</dt>
                <dd className="font-semibold">
                  {item.examDurationMinutes
                    ? `${item.examDurationMinutes}分`
                    : "未設定"}
                </dd>
              </div>
              <div className="rounded-lg bg-gray-50 p-3">
                <Target className="mx-auto size-4" />
                <dt className="mt-1 text-xs text-gray-600">合格基準</dt>
                <dd className="font-semibold">
                  {item.passingScorePercent
                    ? `${item.passingScorePercent}%`
                    : "未設定"}
                </dd>
              </div>
            </dl>
            {!item.canStart && (
              <div className="mt-4 flex gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
                <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                <p>
                  {item.unavailableCode === "INSUFFICIENT_QUESTIONS"
                    ? `模試対象問題が不足しています（必要${item.examQuestionCount ?? 0}問／利用可能${item.availableQuestionCount}問）。`
                    : "試験設定が未完了、または模試が無効です。管理者による設定後に利用できます。"}
                </p>
              </div>
            )}
            <Button
              className="mt-4 min-h-11 w-full"
              disabled={!item.canStart}
              onClick={() => setConfirming(item)}
            >
              模試を開始
            </Button>
          </article>
        ))}
      </div>
      {confirming && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mock-start-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <h2 id="mock-start-title" className="text-lg font-bold">
              模試を開始しますか？
            </h2>
            <p className="mt-3 text-sm leading-6">
              開始した時点から{confirming.examDurationMinutes}
              分の計測が始まります。 ページを閉じても時間は延長されません。
            </p>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-gray-700">
              <li>提出前は正解・解説を表示しません。</li>
              <li>未回答が残っていても提出できます。</li>
              <li>0秒になると自動提出されます。</li>
            </ul>
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                variant="outline"
                className="min-h-11"
                disabled={pending}
                onClick={() => setConfirming(undefined)}
              >
                キャンセル
              </Button>
              <Button className="min-h-11" disabled={pending} onClick={start}>
                {pending ? "開始中…" : "開始する"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
