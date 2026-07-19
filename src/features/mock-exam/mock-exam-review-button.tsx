"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

export function MockExamReviewButton({
  certificationId,
  sessionId,
  questionIds,
}: {
  certificationId: string;
  sessionId: string;
  questionIds: string[];
}) {
  const [pending, setPending] = useState(false);
  const router = useRouter();
  const toast = useToast();
  async function start() {
    if (pending || !questionIds.length) return;
    setPending(true);
    try {
      const response = await fetch("/api/practice/review-sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          certificationId,
          questionIds,
          target: "SELECTED",
          mockExamSessionId: sessionId,
        }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error?.code ?? "START_FAILED");
      router.push(body.firstQuestionUrl);
    } catch (error) {
      toast(
        error instanceof Error
          ? `復習を開始できませんでした（${error.message}）`
          : "復習を開始できませんでした",
        "error",
      );
      setPending(false);
    }
  }
  return (
    <Button
      className="min-h-11"
      disabled={!questionIds.length || pending}
      onClick={() => void start()}
    >
      {pending ? "作成中…" : "間違えた問題を復習"}
    </Button>
  );
}
