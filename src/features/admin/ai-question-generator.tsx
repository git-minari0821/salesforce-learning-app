"use client";

import { useMemo, useState } from "react";
import { Bot, LoaderCircle, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusMessage } from "@/components/ui/status-message";
import { useToast } from "@/components/ui/toast";

type Choice = {
  choiceText: string;
  isCorrect: boolean;
  explanation: string;
  sortOrder: number;
};
type Draft = {
  questionText: string;
  questionType: "SINGLE" | "MULTIPLE";
  correctChoiceCount: number;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  explanation: string;
  choices: Choice[];
  tags: string[];
};
type Row = { index: number; data?: Draft; error?: string; selected: boolean };
type Usage = {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  cachedInputTokens: number;
  reasoningTokens: number;
  questionCount: number;
  tokensPerQuestion: number;
  estimatedCostUsd?: number;
};

export function AiQuestionGenerator({
  certifications,
  categories,
}: {
  certifications: { id: string; name: string }[];
  categories: { id: string; certificationId: string; name: string }[];
}) {
  const toast = useToast();
  const [certificationId, setCertificationId] = useState(
    certifications[0]?.id ?? "",
  );
  const [categoryId, setCategoryId] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [meta, setMeta] = useState<{
    model: string;
    promptVersion: string;
    usage?: Usage;
  }>({ model: "", promptVersion: "" });
  const [pending, setPending] = useState<"generate" | "save" | null>(null);
  const [error, setError] = useState("");
  const visibleCategories = useMemo(
    () => categories.filter((item) => item.certificationId === certificationId),
    [categories, certificationId],
  );
  const selected = rows.filter((row) => row.selected && row.data);

  async function generate(form: FormData) {
    if (pending) return;
    setPending("generate");
    setError("");
    setRows([]);
    try {
      const response = await fetch("/api/admin/ai-questions/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          certificationId,
          categoryId,
          difficulty: form.get("difficulty"),
          questionType: form.get("questionType"),
          count: Number(form.get("count")),
          additionalInstructions: form.get("additionalInstructions"),
        }),
      });
      const body = await response.json();
      if (!response.ok)
        throw new Error(
          body.error === "RATE_LIMITED"
            ? `生成上限です。約${Math.ceil(body.retryAfterSeconds / 60)}分後に再試行してください。`
            : body.error === "AI_NOT_CONFIGURED"
              ? "サーバーのAI設定が完了していません。"
              : "問題案を生成できませんでした。",
        );
      setMeta({
        model: body.model,
        promptVersion: body.promptVersion,
        usage: body.usage,
      });
      setRows(
        body.items.map((row: Omit<Row, "selected">) => ({
          ...row,
          selected: Boolean(row.data),
        })),
      );
      toast("AI問題案を生成しました");
    } catch (cause) {
      const message =
        cause instanceof Error ? cause.message : "生成に失敗しました。";
      setError(message);
      toast(message, "error");
    } finally {
      setPending(null);
    }
  }

  function patch(index: number, update: (draft: Draft) => Draft) {
    setRows((current) =>
      current.map((row) =>
        row.index === index && row.data
          ? { ...row, data: update(row.data) }
          : row,
      ),
    );
  }
  async function save() {
    if (pending || !selected.length) return;
    setPending("save");
    setError("");
    try {
      const response = await fetch("/api/admin/ai-questions/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...meta,
          certificationId,
          categoryId,
          items: selected.map((row) => row.data),
        }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error("下書きを保存できませんでした。");
      const failed = new Map<number, string>(
        body.results
          .filter((item: { error?: string }) => item.error)
          .map((item: { index: number; error: string }) => [
            item.index,
            item.error,
          ]),
      );
      setRows((current) =>
        current.map((row) => {
          const selectedIndex = selected.findIndex(
            (item) => item.index === row.index,
          );
          return selectedIndex < 0
            ? row
            : { ...row, selected: false, error: failed.get(selectedIndex) };
        }),
      );
      toast(`${body.savedCount}問をDRAFT保存しました`);
    } catch (cause) {
      const message =
        cause instanceof Error ? cause.message : "保存に失敗しました。";
      setError(message);
      toast(message, "error");
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void generate(new FormData(event.currentTarget));
        }}
        className="grid gap-4 rounded-xl border bg-white p-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        <Select
          label="資格"
          value={certificationId}
          onChange={(value) => {
            setCertificationId(value);
            setCategoryId("");
          }}
          options={certifications}
        />
        <Select
          label="カテゴリ"
          value={categoryId}
          onChange={setCategoryId}
          options={visibleCategories}
          placeholder
        />
        <NamedSelect
          label="難易度"
          name="difficulty"
          options={[
            ["EASY", "易しい"],
            ["MEDIUM", "普通"],
            ["HARD", "難しい"],
          ]}
        />
        <NamedSelect
          label="問題形式"
          name="questionType"
          options={[
            ["SINGLE", "単一選択"],
            ["MULTIPLE", "複数選択"],
            ["MIXED", "混在"],
          ]}
        />
        <label className="text-sm font-medium">
          生成数
          <select
            name="count"
            className="mt-1 h-11 w-full rounded-lg border px-3"
          >
            {Array.from({ length: 10 }, (_, index) => (
              <option key={index + 1}>{index + 1}</option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium sm:col-span-2 lg:col-span-3">
          追加指示（最大1000文字）
          <textarea
            name="additionalInstructions"
            maxLength={1000}
            className="mt-1 min-h-28 w-full rounded-lg border p-3"
          />
        </label>
        <Button
          type="submit"
          className="h-12 sm:col-span-2 lg:col-span-3"
          disabled={Boolean(pending) || !categoryId}
        >
          {pending === "generate" ? (
            <>
              <LoaderCircle className="animate-spin" />
              生成中…（最大90秒）
            </>
          ) : (
            <>
              <Bot />
              AI生成を開始
            </>
          )}
        </Button>
      </form>
      {error && <StatusMessage type="error">{error}</StatusMessage>}
      {meta.usage && (
        <section
          className="grid grid-cols-2 gap-2 rounded-xl border bg-white p-4 sm:grid-cols-3 lg:grid-cols-6"
          aria-label="AI利用量"
        >
          <UsageItem label="生成問題" value={`${meta.usage.questionCount}問`} />
          <UsageItem label="入力" value={String(meta.usage.inputTokens)} />
          <UsageItem label="出力" value={String(meta.usage.outputTokens)} />
          <UsageItem label="合計" value={String(meta.usage.totalTokens)} />
          <UsageItem
            label="1問あたり"
            value={String(meta.usage.tokensPerQuestion)}
          />
          {meta.usage.estimatedCostUsd !== undefined && (
            <UsageItem
              label="推定費用"
              value={`$${meta.usage.estimatedCostUsd.toFixed(6)}`}
            />
          )}
        </section>
      )}
      {!rows.length && (
        <EmptyState
          title="生成結果はまだありません"
          description="生成した問題は、内容を確認して採用したものだけDRAFT保存できます。"
        />
      )}
      <div className="space-y-4">
        {rows.map((row) =>
          row.data ? (
            <DraftCard
              key={row.index}
              row={{ ...row, data: row.data }}
              select={(checked) =>
                setRows((current) =>
                  current.map((item) =>
                    item.index === row.index
                      ? { ...item, selected: checked }
                      : item,
                  ),
                )
              }
              patch={(update) => patch(row.index, update)}
            />
          ) : (
            <StatusMessage key={row.index} type="error">
              問題{row.index + 1}: {row.error}
            </StatusMessage>
          ),
        )}
      </div>
      {rows.length > 0 && (
        <div className="sticky bottom-0 border-t bg-white/95 py-3 backdrop-blur">
          <Button
            type="button"
            className="h-12 w-full sm:w-auto sm:min-w-64"
            disabled={Boolean(pending) || !selected.length}
            onClick={save}
          >
            {pending === "save" ? (
              <>
                <LoaderCircle className="animate-spin" />
                保存中…
              </>
            ) : (
              <>
                <Save />
                採用した{selected.length}問をDRAFT保存
              </>
            )}
          </Button>
        </div>
      )}
    </div>
  );
}

function UsageItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-lg bg-gray-50 p-3">
      <p className="text-xs text-gray-600">{label}</p>
      <p className="mt-1 font-semibold break-words">{value}</p>
    </div>
  );
}

function Select({
  label,
  value,
  onChange,
  options,
  placeholder = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { id: string; name: string }[];
  placeholder?: boolean;
}) {
  return (
    <label className="text-sm font-medium">
      {label}
      <select
        className="mt-1 h-11 w-full rounded-lg border px-3"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required
      >
        {placeholder && <option value="">選択してください</option>}
        {options.map((item) => (
          <option key={item.id} value={item.id}>
            {item.name}
          </option>
        ))}
      </select>
    </label>
  );
}
function NamedSelect({
  label,
  name,
  options,
}: {
  label: string;
  name: string;
  options: string[][];
}) {
  return (
    <label className="text-sm font-medium">
      {label}
      <select name={name} className="mt-1 h-11 w-full rounded-lg border px-3">
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}
function DraftCard({
  row,
  select,
  patch,
}: {
  row: Row & { data: Draft };
  select: (checked: boolean) => void;
  patch: (update: (draft: Draft) => Draft) => void;
}) {
  const data = row.data;
  return (
    <article className="min-w-0 rounded-xl border bg-white p-4">
      <label className="flex min-h-11 items-center gap-3 font-semibold">
        <input
          type="checkbox"
          checked={row.selected}
          onChange={(event) => select(event.target.checked)}
        />
        この問題を採用
      </label>
      <label className="mt-3 block text-sm font-medium">
        問題文
        <textarea
          className="mt-1 min-h-24 w-full rounded-lg border p-3"
          value={data.questionText}
          onChange={(event) =>
            patch((draft) => ({ ...draft, questionText: event.target.value }))
          }
        />
      </label>
      <p className="mt-3 text-sm font-medium">
        {data.questionType}・正解{data.correctChoiceCount}件・{data.difficulty}
      </p>
      <label className="mt-3 block text-sm font-medium">
        総合解説
        <textarea
          className="mt-1 min-h-24 w-full rounded-lg border p-3"
          value={data.explanation}
          onChange={(event) =>
            patch((draft) => ({ ...draft, explanation: event.target.value }))
          }
        />
      </label>
      <div className="mt-3 space-y-2">
        {data.choices.map((choice, index) => (
          <div key={choice.sortOrder} className="rounded-lg border p-3">
            <label className="flex min-h-11 items-center gap-2">
              <input
                type="checkbox"
                checked={choice.isCorrect}
                onChange={(event) =>
                  patch((draft) => ({
                    ...draft,
                    choices: draft.choices.map((item, i) =>
                      i === index
                        ? { ...item, isCorrect: event.target.checked }
                        : item,
                    ),
                  }))
                }
              />
              正解
            </label>
            <textarea
              aria-label={`選択肢${index + 1}`}
              className="min-h-20 w-full rounded-lg border p-2"
              value={choice.choiceText}
              onChange={(event) =>
                patch((draft) => ({
                  ...draft,
                  choices: draft.choices.map((item, i) =>
                    i === index
                      ? { ...item, choiceText: event.target.value }
                      : item,
                  ),
                }))
              }
            />
            <textarea
              aria-label={`選択肢${index + 1}の解説`}
              className="mt-2 min-h-20 w-full rounded-lg border p-2"
              value={choice.explanation}
              onChange={(event) =>
                patch((draft) => ({
                  ...draft,
                  choices: draft.choices.map((item, i) =>
                    i === index
                      ? { ...item, explanation: event.target.value }
                      : item,
                  ),
                }))
              }
            />
          </div>
        ))}
      </div>
      {row.error && (
        <div className="mt-3">
          <StatusMessage type="error">{row.error}</StatusMessage>
        </div>
      )}
    </article>
  );
}
