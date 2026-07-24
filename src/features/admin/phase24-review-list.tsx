"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Eye, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

type Question = {
  id: string;
  version: number;
  questionText: string;
  questionType: string;
  difficulty: string;
  explanation: string;
  qualityScore: number | null;
  aiQualityReviewStatus: string;
  manualReviewStatus: string;
  manualReviewNote: string | null;
  certification: { name: string; slug: string };
  category: { name: string };
  choices: {
    id: string;
    choiceText: string;
    explanation: string | null;
    isCorrect: boolean;
    sortOrder: number;
  }[];
  warnings: string[];
  similarityWarnings: {
    id: string;
    score: number;
    stem: number;
    correct: number;
    choices: number;
  }[];
  finalReview: {
    decision: string | null;
    score: number | null;
    reasons: unknown;
    sampleDecision: string | null;
    sampleMatches: boolean | null;
  } | null;
};

const decisions = [
  ["PENDING", "未判定"],
  ["ACCEPTED", "採用"],
  ["NEEDS_REVISION", "要修正"],
  ["ON_HOLD", "保留"],
  ["EXCLUDED", "除外"],
] as const;

export function Phase24ReviewList({ questions }: { questions: Question[] }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, startTransition] = useTransition();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [preview, setPreview] = useState<string | null>(null);
  const accepted = useMemo(
    () =>
      questions.filter(
        (question) =>
          question.manualReviewStatus === "ACCEPTED" &&
          selected.has(question.id),
      ),
    [questions, selected],
  );

  function save(question: Question, decision: string, note: string) {
    startTransition(async () => {
      const response = await fetch("/api/admin/questions/phase23/review", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          questionId: question.id,
          version: question.version,
          decision,
          note,
        }),
      });
      if (!response.ok) {
        toast("レビュー判定を保存できませんでした。", "error");
        return;
      }
      toast("レビュー判定を保存しました。公開状態は変更していません。");
      router.refresh();
    });
  }

  function runPreview() {
    startTransition(async () => {
      const response = await fetch("/api/admin/questions/phase23/review", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          items: accepted.map(({ id, version }) => ({
            questionId: id,
            version,
          })),
        }),
      });
      if (!response.ok) {
        toast("公開プレビューを作成できませんでした。", "error");
        return;
      }
      const result = (await response.json()) as {
        wouldPublish: number;
        previewOnly: boolean;
      };
      setPreview(
        `${result.wouldPublish}問が公開候補です。このPhaseではDB更新を行いません。`,
      );
    });
  }

  return (
    <div className="space-y-5">
      <section
        aria-label="公開プレビュー"
        className="sticky top-2 z-10 rounded-xl border bg-white/95 p-4 shadow-sm backdrop-blur"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 text-sm">
            <p className="font-semibold">公開前プレビューモード</p>
            <p className="text-gray-600">
              この画面からPUBLISHEDへの変更はできません。1単位は最大30問です。
            </p>
          </div>
          <Button
            type="button"
            className="min-h-11 w-full sm:w-auto"
            disabled={pending || accepted.length === 0}
            onClick={runPreview}
          >
            <Eye aria-hidden="true" />
            選択した採用候補を確認（{accepted.length}）
          </Button>
        </div>
        {preview && (
          <p role="status" className="mt-3 text-sm text-emerald-700">
            <CheckCircle2 className="mr-1 inline size-4" aria-hidden="true" />
            {preview}
          </p>
        )}
      </section>

      {questions.map((question, index) => (
        <ReviewCard
          key={question.id}
          question={question}
          number={index + 1}
          disabled={pending}
          selected={selected.has(question.id)}
          onSelected={(checked) =>
            setSelected((current) => {
              const next = new Set(current);
              if (checked) next.add(question.id);
              else next.delete(question.id);
              return next;
            })
          }
          onSave={save}
        />
      ))}
    </div>
  );
}

function ReviewCard({
  question,
  number,
  disabled,
  selected,
  onSelected,
  onSave,
}: {
  question: Question;
  number: number;
  disabled: boolean;
  selected: boolean;
  onSelected: (checked: boolean) => void;
  onSave: (question: Question, decision: string, note: string) => void;
}) {
  const [decision, setDecision] = useState(question.manualReviewStatus);
  const [note, setNote] = useState(question.manualReviewNote ?? "");
  return (
    <article className="min-w-0 rounded-xl border bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="text-xs font-semibold text-gray-500">問題 {number}</p>
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="rounded-full bg-gray-100 px-2 py-1">
            {question.category.name}
          </span>
          <span className="rounded-full bg-gray-100 px-2 py-1">
            {question.difficulty}
          </span>
          <span className="rounded-full bg-gray-100 px-2 py-1">
            {question.questionType}
          </span>
          <span className="rounded-full bg-blue-50 px-2 py-1 text-blue-800">
            品質 {question.qualityScore ?? "未設定"}
          </span>
        </div>
      </div>
      <h2 className="mt-3 text-base font-semibold break-words whitespace-pre-wrap">
        {question.questionText}
      </h2>
      {question.finalReview && (
        <section className="mt-3 rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm">
          <p className="font-semibold">
            Phase25最終判定: {question.finalReview.decision ?? "未完了"}
            {question.finalReview.score !== null
              ? `（${question.finalReview.score}点）`
              : ""}
          </p>
          {question.finalReview.sampleDecision && (
            <p className="mt-1">
              サンプル監査: {question.finalReview.sampleDecision} /
              公開可否一致:
              {question.finalReview.sampleMatches ? "一致" : "不一致"}
            </p>
          )}
          {Array.isArray(question.finalReview.reasons) && (
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {question.finalReview.reasons.map((reason) => (
                <li key={String(reason)}>{String(reason)}</li>
              ))}
            </ul>
          )}
        </section>
      )}

      <ol className="mt-4 space-y-2">
        {question.choices.map((choice, index) => (
          <li
            key={choice.id}
            className={`min-w-0 rounded-lg border p-3 text-sm ${
              choice.isCorrect ? "border-emerald-500 bg-emerald-50" : ""
            }`}
          >
            <p className="break-words">
              <span className="font-semibold">
                {index + 1}. {choice.isCorrect ? "✓ 正解: " : ""}
              </span>
              {choice.choiceText}
            </p>
            <p className="mt-1 break-words text-gray-600">
              解説: {choice.explanation}
            </p>
          </li>
        ))}
      </ol>

      <section className="mt-4 rounded-lg bg-gray-50 p-3">
        <h3 className="text-sm font-semibold">総合解説</h3>
        <p className="mt-1 text-sm break-words whitespace-pre-wrap">
          {question.explanation}
        </p>
      </section>

      {(question.warnings.length > 0 ||
        question.similarityWarnings.length > 0) && (
        <section className="mt-4 rounded-lg border border-amber-300 bg-amber-50 p-3">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <ShieldAlert className="size-4" aria-hidden="true" />
            自動検査警告
          </h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            {question.warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
            {question.similarityWarnings.map((warning) => (
              <li key={warning.id}>
                類似候補あり（総合 {Math.round(warning.score * 100)}%・問題文{" "}
                {Math.round(warning.stem * 100)}%）
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-5 grid gap-3 sm:grid-cols-[12rem_1fr_auto] sm:items-end">
        <label className="grid gap-1 text-sm font-medium">
          手動レビュー状態
          <select
            className="min-h-11 rounded-md border bg-white px-3"
            value={decision}
            onChange={(event) => setDecision(event.target.value)}
          >
            {decisions.map(([value, label]) => (
              <option key={value} value={value} disabled={value === "PENDING"}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-medium">
          レビューメモ
          <textarea
            className="min-h-24 resize-y rounded-md border px-3 py-2"
            maxLength={2000}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </label>
        <Button
          type="button"
          className="min-h-11 w-full sm:w-auto"
          disabled={disabled || decision === "PENDING"}
          onClick={() => onSave(question, decision, note)}
        >
          判定を保存
        </Button>
      </div>
      <label className="mt-4 flex min-h-11 items-center gap-3 text-sm">
        <input
          type="checkbox"
          className="size-5"
          checked={selected}
          disabled={question.manualReviewStatus !== "ACCEPTED"}
          onChange={(event) => onSelected(event.target.checked)}
        />
        公開プレビューへ含める（採用済みのみ）
      </label>
    </article>
  );
}
