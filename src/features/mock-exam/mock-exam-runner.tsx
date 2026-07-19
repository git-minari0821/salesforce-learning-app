"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Check, Flag, Menu, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

type ExamQuestion = {
  sessionQuestionId: string;
  position: number;
  isMarked: boolean;
  answered: boolean;
  selectedChoiceIds: string[];
  question: {
    id: string;
    questionText: string;
    questionType: "SINGLE" | "MULTIPLE";
    correctChoiceCount: number;
    choices: { id: string; choiceText: string; sortOrder: number }[];
  };
};
type State = {
  id: string;
  certificationName: string;
  status: string;
  expiresAt: string;
  serverNow: string;
  questionCount: number;
  version: number;
  questions: ExamQuestion[];
};

export function MockExamRunner({ initial }: { initial: State }) {
  const router = useRouter();
  const toast = useToast();
  const [questions, setQuestions] = useState(initial.questions);
  const [index, setIndex] = useState(0);
  const versionRef = useRef(initial.version);
  const [pending, setPending] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [submitOpen, setSubmitOpen] = useState(false);
  const [remaining, setRemaining] = useState(() =>
    Math.max(
      0,
      Math.ceil(
        (new Date(initial.expiresAt).getTime() -
          new Date(initial.serverNow).getTime()) /
          1000,
      ),
    ),
  );
  const current = questions[index];
  const unanswered = questions.filter((question) => !question.answered).length;

  async function submit(auto = false) {
    if (pending) return;
    setPending(true);
    try {
      const response = await fetch(`/api/mock-exams/${initial.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ version: versionRef.current }),
      });
      const body = await response.json();
      if (!response.ok && body.error !== "ALREADY_SUBMITTED")
        throw new Error(body.error ?? "SUBMIT_FAILED");
      router.replace(`/mock-exams/${initial.id}/result`);
    } catch (error) {
      toast(
        auto
          ? "自動提出を確認しています。ページを再読み込みしてください。"
          : error instanceof Error
            ? `提出できませんでした（${error.message}）`
            : "提出できませんでした",
        "error",
      );
      setPending(false);
    }
  }

  useEffect(() => {
    if (initial.status !== "IN_PROGRESS") {
      router.replace(`/mock-exams/${initial.id}/result`);
      return;
    }
    const deadline = Date.now() + remaining * 1000;
    const timer = window.setInterval(() => {
      const next = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setRemaining(next);
      if (next === 0) {
        void submit(true);
      }
    }, 1000);
    return () => window.clearInterval(timer);
    // submit intentionally uses the latest render and is guarded by pending.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial.id, initial.status, router]);

  async function save(selectedChoiceIds: string[], isMarked: boolean) {
    if (pending) return;
    setPending(true);
    try {
      const response = await fetch(`/api/mock-exams/${initial.id}/answers`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionQuestionId: current.sessionQuestionId,
          selectedChoiceIds,
          isMarked,
          version: versionRef.current,
        }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "SAVE_FAILED");
      versionRef.current = body.version;
      setQuestions((items) =>
        items.map((item, itemIndex) =>
          itemIndex === index
            ? {
                ...item,
                selectedChoiceIds,
                answered: selectedChoiceIds.length > 0,
                isMarked,
              }
            : item,
        ),
      );
    } catch (error) {
      toast(
        error instanceof Error
          ? `回答を保存できませんでした（${error.message}）`
          : "回答を保存できませんでした",
        "error",
      );
      if (error instanceof Error && error.message === "VERSION_CONFLICT")
        router.refresh();
    } finally {
      setPending(false);
    }
  }

  function toggleChoice(choiceId: string) {
    const selected = current.selectedChoiceIds;
    const next =
      current.question.questionType === "SINGLE"
        ? [choiceId]
        : selected.includes(choiceId)
          ? selected.filter((id) => id !== choiceId)
          : selected.length < current.question.correctChoiceCount
            ? [...selected, choiceId]
            : selected;
    if (next !== selected) void save(next, current.isMarked);
  }

  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;
  const warning = remaining <= 300;
  return (
    <main className="mx-auto w-full max-w-7xl min-w-0 flex-1 overflow-x-hidden px-4 py-4 sm:px-6 sm:py-6">
      <header className="sticky top-0 z-20 -mx-4 flex min-h-14 items-center justify-between gap-3 border-b bg-white/95 px-4 backdrop-blur sm:-mx-6 sm:px-6">
        <div className="min-w-0">
          <p className="truncate text-xs text-gray-600">
            {initial.certificationName}
          </p>
          <p className="font-semibold">
            問題 {index + 1} / {initial.questionCount}
          </p>
        </div>
        <div
          className={cn(
            "flex min-h-11 items-center gap-2 rounded-lg px-3 font-mono text-lg font-bold",
            warning ? "bg-red-50 text-red-800" : "bg-sky-50 text-sky-900",
          )}
          aria-live="polite"
          aria-label={`残り時間 ${minutes}分${seconds}秒`}
        >
          <Timer className="size-5" />
          {minutes}:{String(seconds).padStart(2, "0")}
        </div>
      </header>
      {remaining <= 60 && (
        <div className="mt-4 flex gap-2 rounded-lg bg-red-50 p-3 text-sm font-semibold text-red-900">
          <AlertTriangle className="size-5 shrink-0" />
          残り1分です。0秒になると自動提出されます。
        </div>
      )}
      {remaining > 60 && remaining <= 300 && (
        <div className="mt-4 flex gap-2 rounded-lg bg-amber-50 p-3 text-sm font-semibold text-amber-900">
          <AlertTriangle className="size-5 shrink-0" />
          残り5分以内です。
        </div>
      )}
      <div className="mt-5 grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <section className="min-w-0 rounded-2xl border bg-white p-4 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-sky-800">
              {current.question.questionType === "SINGLE"
                ? "単一選択（1つ選択）"
                : `複数選択（${current.question.correctChoiceCount}つ選択）`}
            </p>
            <Button
              type="button"
              variant={current.isMarked ? "secondary" : "outline"}
              className="min-h-11"
              disabled={pending}
              onClick={() =>
                void save(current.selectedChoiceIds, !current.isMarked)
              }
            >
              <Flag className="size-4" />
              {current.isMarked ? "見直し中" : "見直しに追加"}
            </Button>
          </div>
          <h1 className="mt-5 text-lg leading-8 font-semibold break-words whitespace-pre-wrap sm:text-xl">
            {current.question.questionText}
          </h1>
          <div className="mt-5 space-y-3">
            {current.question.choices.map((choice, choiceIndex) => {
              const selected = current.selectedChoiceIds.includes(choice.id);
              return (
                <button
                  key={choice.id}
                  type="button"
                  disabled={pending}
                  aria-pressed={selected}
                  onClick={() => toggleChoice(choice.id)}
                  className={cn(
                    "flex min-h-14 w-full min-w-0 items-start gap-3 rounded-xl border p-4 text-left transition focus-visible:ring-3 focus-visible:ring-sky-300 focus-visible:outline-none",
                    selected
                      ? "border-sky-600 bg-sky-50"
                      : "hover:border-sky-300 hover:bg-gray-50",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-7 shrink-0 items-center justify-center rounded-full border text-sm font-semibold",
                      selected && "border-sky-700 bg-sky-700 text-white",
                    )}
                  >
                    {selected ? <Check className="size-4" /> : choiceIndex + 1}
                  </span>
                  <span className="min-w-0 leading-7 break-words whitespace-pre-wrap">
                    {choice.choiceText}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3">
            <Button
              variant="outline"
              className="min-h-11"
              disabled={index === 0 || pending}
              onClick={() => setIndex(index - 1)}
            >
              前の問題
            </Button>
            <Button
              className="min-h-11"
              disabled={index === questions.length - 1 || pending}
              onClick={() => setIndex(index + 1)}
            >
              次の問題
            </Button>
          </div>
        </section>
        <aside className="hidden rounded-2xl border bg-white p-4 lg:block">
          <Palette questions={questions} index={index} onSelect={setIndex} />
          <Button
            variant="destructive"
            className="mt-5 min-h-11 w-full"
            onClick={() => setSubmitOpen(true)}
          >
            模試を提出
          </Button>
        </aside>
      </div>
      <div className="fixed right-4 bottom-4 z-30 flex gap-2 lg:hidden">
        <Button
          variant="outline"
          className="min-h-11 bg-white shadow-lg"
          onClick={() => setPaletteOpen(true)}
        >
          <Menu className="size-4" />
          問題一覧
        </Button>
        <Button
          variant="destructive"
          className="min-h-11 shadow-lg"
          onClick={() => setSubmitOpen(true)}
        >
          提出
        </Button>
      </div>
      {paletteOpen && (
        <div
          className="fixed inset-0 z-40 flex items-end bg-black/40 p-4 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="問題一覧"
        >
          <div className="max-h-[80vh] w-full overflow-y-auto rounded-2xl bg-white p-5">
            <Palette
              questions={questions}
              index={index}
              onSelect={(next) => {
                setIndex(next);
                setPaletteOpen(false);
              }}
            />
            <Button
              variant="outline"
              className="mt-5 min-h-11 w-full"
              onClick={() => setPaletteOpen(false)}
            >
              閉じる
            </Button>
          </div>
        </div>
      )}
      {submitOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="submit-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-5">
            <h2 id="submit-title" className="text-lg font-bold">
              模試を提出しますか？
            </h2>
            <p className="mt-3 text-sm leading-6">
              未回答は{unanswered}問です。提出後は回答を変更できません。
            </p>
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                variant="outline"
                className="min-h-11"
                disabled={pending}
                onClick={() => setSubmitOpen(false)}
              >
                戻る
              </Button>
              <Button
                variant="destructive"
                className="min-h-11"
                disabled={pending}
                onClick={() => void submit(false)}
              >
                {pending ? "提出中…" : "提出を確定"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

function Palette({
  questions,
  index,
  onSelect,
}: {
  questions: ExamQuestion[];
  index: number;
  onSelect: (index: number) => void;
}) {
  return (
    <div>
      <h2 className="font-bold">問題一覧</h2>
      <div className="mt-3 grid grid-cols-5 gap-2">
        {questions.map((question, questionIndex) => (
          <button
            key={question.sessionQuestionId}
            type="button"
            aria-label={`問題${question.position} ${
              question.isMarked
                ? "見直し中"
                : question.answered
                  ? "回答済み"
                  : "未回答"
            }`}
            onClick={() => onSelect(questionIndex)}
            className={cn(
              "relative min-h-11 rounded-lg border text-sm font-semibold focus-visible:ring-3 focus-visible:ring-sky-300 focus-visible:outline-none",
              questionIndex === index && "ring-2 ring-sky-700",
              question.isMarked
                ? "border-amber-500 bg-amber-50 text-amber-900"
                : question.answered
                  ? "border-emerald-500 bg-emerald-50 text-emerald-900"
                  : "bg-white text-gray-700",
            )}
          >
            {question.position}
            <span className="sr-only">
              {question.isMarked
                ? "見直し中"
                : question.answered
                  ? "回答済み"
                  : "未回答"}
            </span>
          </button>
        ))}
      </div>
      <div className="mt-4 space-y-1 text-xs text-gray-600">
        <p>白: 未回答</p>
        <p>緑: 回答済み</p>
        <p>黄: 見直し中</p>
      </div>
    </div>
  );
}
