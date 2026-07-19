"use client";

import { useState } from "react";
import { Bot, LoaderCircle, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SafeMarkdown } from "@/components/ui/safe-markdown";

const notice =
  "AIによる補助解説です。内容に誤りや古い情報が含まれる可能性があります。最終的にはSalesforce公式ドキュメントを確認してください。";
type Exchange = { question: string; answer: string };

export function AiTutor({
  answerId,
  questionId,
}: {
  answerId: string;
  questionId: string;
}) {
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string>();

  async function ask() {
    const value = question.trim();
    if (!value || value.length > 1000 || streaming) return;
    setStreaming(true);
    setError(undefined);
    setQuestion("");
    const index = exchanges.length;
    setExchanges((current) => [...current, { question: value, answer: "" }]);
    try {
      const response = await fetch("/api/ai-tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answerId, questionId, question: value }),
      });
      if (!response.ok || !response.body)
        throw new Error(
          response.status === 429
            ? "質問回数の上限に達しました。しばらく待ってからお試しください。"
            : "AI補助解説を取得できませんでした。",
        );
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      while (true) {
        const { done, value: chunk } = await reader.read();
        buffer += decoder.decode(chunk, { stream: !done });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line) continue;
          const event = JSON.parse(line) as { type: string; text?: string };
          if (event.type === "delta" && event.text)
            setExchanges((current) =>
              current.map((item, i) =>
                i === index
                  ? { ...item, answer: item.answer + event.text }
                  : item,
              ),
            );
          if (event.type === "error")
            throw new Error("AI補助解説の通信が中断されました。");
        }
        if (done) break;
      }
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "AI補助解説を取得できませんでした。",
      );
    } finally {
      setStreaming(false);
    }
  }

  if (!open)
    return (
      <Button
        type="button"
        variant="secondary"
        className="mt-5 min-h-11 w-full sm:w-auto"
        onClick={() => setOpen(true)}
      >
        <Bot />
        AIに質問する
      </Button>
    );
  return (
    <section
      className="mt-5 min-w-0 rounded-xl border bg-white p-4 sm:p-5"
      aria-label="AI補助解説"
    >
      <div className="flex items-center gap-2 font-semibold">
        <Bot className="size-5 text-sky-700" />
        AIに質問する
      </div>
      <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-900">
        {notice}
      </p>
      {exchanges.length > 0 && (
        <div className="mt-5 space-y-5">
          {exchanges.map((exchange, index) => (
            <div key={index} className="min-w-0 space-y-3">
              <div className="ml-auto max-w-[92%] rounded-xl bg-sky-50 p-3 text-sm break-words">
                <span className="font-semibold">質問：</span>
                {exchange.question}
              </div>
              <div
                className="min-h-12 rounded-xl border p-4"
                aria-live="polite"
              >
                {exchange.answer ? (
                  <SafeMarkdown>{exchange.answer}</SafeMarkdown>
                ) : streaming && index === exchanges.length - 1 ? (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <LoaderCircle className="size-4 animate-spin" />
                    回答を生成中…
                  </div>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800"
        >
          <p>{error}</p>
          <p className="mt-1">上の正式解説をご確認ください。</p>
        </div>
      )}
      <form
        className="mt-5"
        onSubmit={(event) => {
          event.preventDefault();
          void ask();
        }}
      >
        <label htmlFor="ai-tutor-question" className="text-sm font-medium">
          追加で聞きたいこと
        </label>
        <textarea
          id="ai-tutor-question"
          rows={3}
          maxLength={1000}
          value={question}
          disabled={streaming}
          onChange={(event) => setQuestion(event.target.value)}
          className="mt-2 w-full resize-y rounded-lg border px-3 py-3 text-base"
          placeholder="例：この選択肢が誤りになる理由を、具体例で教えてください"
        />
        <div className="mt-2 flex flex-col-reverse items-stretch gap-2 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-xs text-gray-600">
            {question.length} / 1000文字
          </span>
          <Button
            type="submit"
            className="min-h-11 w-full sm:w-auto"
            disabled={!question.trim() || streaming}
          >
            {streaming ? (
              <>
                <LoaderCircle className="animate-spin" />
                送信中…
              </>
            ) : (
              <>
                <Send />
                質問を送信
              </>
            )}
          </Button>
        </div>
      </form>
    </section>
  );
}
