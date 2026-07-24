"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

type Decision = "ACCEPTED" | "NEEDS_REVISION" | "ON_HOLD" | "EXCLUDED";
type ReviewQuestion = {
  id: string;
  version: number;
  questionText: string;
  questionType: "SINGLE" | "MULTIPLE";
  correctChoiceCount: number;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  explanation: string;
  qualityScore: number | null;
  aiQualityReviewStatus: string;
  manualReviewStatus: string;
  manualReviewNote: string | null;
  status: string;
  verifiedAt: string | null;
  isMockExamEligible: boolean;
  categoryName: string;
  isCandidate: boolean;
  choices: {
    id: string;
    choiceText: string;
    isCorrect: boolean;
    explanation: string | null;
  }[];
};

const decisionLabels: Record<Decision, string> = {
  ACCEPTED: "採用",
  NEEDS_REVISION: "要修正",
  ON_HOLD: "保留",
  EXCLUDED: "除外",
};

export function Phase22ReviewList({
  questions,
}: {
  questions: ReviewQuestion[];
}) {
  const router = useRouter();
  const toast = useToast();
  const [rows, setRows] = useState(questions);
  const [selected, setSelected] = useState<string[]>([]);
  const [pendingId, setPendingId] = useState<string>();
  const selectedItems = useMemo(
    () =>
      rows
        .filter(
          ({ id, manualReviewStatus, isCandidate }) =>
            selected.includes(id) &&
            manualReviewStatus === "ACCEPTED" &&
            isCandidate,
        )
        .map(({ id, version }) => ({ questionId: id, version })),
    [rows, selected],
  );

  async function saveDecision(
    question: ReviewQuestion,
    decision: Decision,
    note: string,
  ) {
    if (pendingId) return;
    setPendingId(question.id);
    try {
      const response = await fetch("/api/admin/questions/phase20/review", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId: question.id,
          version: question.version,
          decision,
          note,
        }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "REVIEW_FAILED");
      setRows((current) =>
        current.map((row) =>
          row.id === question.id
            ? {
                ...row,
                version: body.version,
                manualReviewStatus: decision,
                manualReviewNote: note || null,
              }
            : row,
        ),
      );
      if (decision !== "ACCEPTED")
        setSelected((current) => current.filter((id) => id !== question.id));
      toast(`${decisionLabels[decision]}として保存しました。`);
    } catch (error) {
      toast(
        error instanceof Error ? error.message : "レビューを保存できません。",
        "error",
      );
    } finally {
      setPendingId(undefined);
    }
  }

  function openConfirmation() {
    if (!selectedItems.length) return;
    const ids = selectedItems.map(({ questionId }) => questionId).join(",");
    router.push(
      `/admin/questions/phase20/confirm?ids=${encodeURIComponent(ids)}`,
    );
  }

  return (
    <section className="mt-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-semibold">Phase22 問題別レビュー</h2>
          <p className="mt-1 text-sm text-gray-600">
            採用判定だけでは公開されません。明示的に選択して確認画面へ進みます。
          </p>
        </div>
        <Button
          className="min-h-11"
          disabled={!selectedItems.length}
          onClick={openConfirmation}
        >
          選択した{selectedItems.length}問の公開確認
        </Button>
      </div>
      <div className="mt-4 space-y-4">
        {rows.map((question) => (
          <article
            key={question.id}
            className="min-w-0 rounded-xl border bg-white p-4"
          >
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                aria-label={`${question.questionText}を公開対象に選択`}
                className="mt-1 size-5 shrink-0"
                disabled={
                  question.manualReviewStatus !== "ACCEPTED" ||
                  !question.isCandidate
                }
                checked={selected.includes(question.id)}
                onChange={(event) =>
                  setSelected((current) =>
                    event.target.checked
                      ? [...current, question.id]
                      : current.filter((id) => id !== question.id),
                  )
                }
              />
              <div className="min-w-0 flex-1">
                <p className="font-medium break-words">
                  {question.questionText}
                </p>
                <p className="mt-1 text-xs text-gray-600">
                  {question.categoryName}・{question.difficulty}・
                  {question.questionType}
                  {question.questionType === "MULTIPLE"
                    ? `（${question.correctChoiceCount}件選択）`
                    : ""}
                  ・AI品質 {question.qualityScore ?? "未設定"}・
                  {question.aiQualityReviewStatus}
                </p>
                <p className="mt-1 text-xs text-gray-600">
                  手動判定 {question.manualReviewStatus}・status{" "}
                  {question.status}・verifiedAt{" "}
                  {question.verifiedAt ?? "未設定"}・模試対象{" "}
                  {question.isMockExamEligible ? "はい" : "いいえ"}
                  {question.isCandidate ? "・60問候補" : ""}
                </p>
              </div>
            </div>
            <details className="mt-3 rounded-lg bg-gray-50 p-3">
              <summary className="min-h-11 cursor-pointer font-medium">
                選択肢・正解・解説・重複警告を確認
              </summary>
              <ol className="mt-3 space-y-3">
                {question.choices.map((choice, index) => (
                  <li
                    key={choice.id}
                    className="rounded-lg border bg-white p-3"
                  >
                    <p className="break-words">
                      {index + 1}. {choice.choiceText}{" "}
                      <strong>{choice.isCorrect ? "✓ 正解" : "✗ 誤答"}</strong>
                    </p>
                    <p className="mt-1 text-sm break-words text-gray-600">
                      {choice.explanation || "選択肢別解説なし"}
                    </p>
                  </li>
                ))}
              </ol>
              <div className="mt-3 rounded-lg border bg-white p-3">
                <h3 className="font-medium">総合解説</h3>
                <p className="mt-1 text-sm leading-6 break-words">
                  {question.explanation}
                </p>
              </div>
              <p className="mt-3 text-sm">
                類似・重複警告:{" "}
                {question.isCandidate
                  ? "候補選定時の重複除外を通過"
                  : "候補外。類似論点または品質上の懸念を再確認"}
              </p>
            </details>
            <DecisionForm
              key={`${question.id}-${question.version}`}
              question={question}
              disabled={Boolean(pendingId)}
              onSave={saveDecision}
            />
          </article>
        ))}
      </div>
    </section>
  );
}

function DecisionForm({
  question,
  disabled,
  onSave,
}: {
  question: ReviewQuestion;
  disabled: boolean;
  onSave: (
    question: ReviewQuestion,
    decision: Decision,
    note: string,
  ) => Promise<void>;
}) {
  const [decision, setDecision] = useState<Decision>(
    question.manualReviewStatus === "PENDING"
      ? "ON_HOLD"
      : (question.manualReviewStatus as Decision),
  );
  const [note, setNote] = useState(question.manualReviewNote ?? "");
  return (
    <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,12rem)_1fr_auto]">
      <label className="text-sm font-medium">
        レビュー判定
        <select
          className="mt-1 h-11 w-full rounded-lg border bg-white px-3"
          value={decision}
          onChange={(event) => setDecision(event.target.value as Decision)}
        >
          {Object.entries(decisionLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm font-medium">
        レビューメモ
        <input
          className="mt-1 h-11 w-full min-w-0 rounded-lg border px-3"
          maxLength={2000}
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      </label>
      <Button
        className="min-h-11 self-end"
        disabled={disabled}
        onClick={() => onSave(question, decision, note)}
      >
        判定を保存
      </Button>
    </div>
  );
}
