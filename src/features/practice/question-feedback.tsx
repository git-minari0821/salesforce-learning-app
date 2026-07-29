"use client";

import { useState } from "react";
import { Flag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

const reasons = {
  POSSIBLE_WRONG_ANSWER: "正解に疑問がある",
  UNCLEAR_EXPLANATION: "解説が分かりにくい",
  AMBIGUOUS_QUESTION: "問題文が曖昧",
  UNNATURAL_CHOICES: "選択肢が不自然",
  POSSIBLY_OUTDATED: "情報が古い可能性",
  DUPLICATE: "類似・重複問題",
  OTHER: "その他",
} as const;

export function QuestionFeedback({
  questionId,
  answerId,
}: {
  questionId: string;
  answerId: string;
}) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<keyof typeof reasons>(
    "UNCLEAR_EXPLANATION",
  );
  const [comment, setComment] = useState("");
  const [pending, setPending] = useState(false);
  async function submit() {
    if (pending) return;
    setPending(true);
    const response = await fetch("/api/question-feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questionId, answerId, reason, comment }),
    });
    setPending(false);
    if (!response.ok) {
      toast(
        response.status === 409
          ? "同じ内容はすでに報告済みです。"
          : "報告を送信できませんでした。",
        "error",
      );
      return;
    }
    toast("ご報告ありがとうございます。管理者が確認します。");
    setOpen(false);
    setComment("");
  }
  return (
    <div className="mt-4 border-t pt-4">
      <Button
        type="button"
        variant="ghost"
        className="min-h-11"
        onClick={() => setOpen(!open)}
      >
        <Flag className="size-4" /> この問題を報告
      </Button>
      {open && (
        <div className="mt-3 rounded-xl border bg-white p-4">
          <label className="text-sm font-semibold">
            理由
            <select
              className="mt-2 min-h-11 w-full rounded-lg border px-3"
              value={reason}
              onChange={(event) =>
                setReason(event.target.value as keyof typeof reasons)
              }
            >
              {Object.entries(reasons).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="mt-3 block text-sm font-semibold">
            コメント（任意・500文字まで）
            <textarea
              className="mt-2 min-h-24 w-full rounded-lg border p-3"
              maxLength={500}
              value={comment}
              onChange={(event) => setComment(event.target.value)}
            />
          </label>
          <Button
            type="button"
            className="mt-3 min-h-11 w-full sm:w-auto"
            disabled={pending}
            onClick={submit}
          >
            {pending ? "送信中…" : "報告を送信"}
          </Button>
        </div>
      )}
    </div>
  );
}
