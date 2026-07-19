"use client";
import { useActionState, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { saveQuestionAction } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { StatusMessage } from "@/components/ui/status-message";
import { useSaveShortcut, useUnsavedChanges } from "@/hooks/use-form-ux";

type Choice = {
  choiceText: string;
  isCorrect: boolean;
  explanation: string;
  sortOrder: number;
};
type Data = {
  id?: string;
  version?: number;
  certificationId: string;
  categoryId: string;
  questionText: string;
  questionType: "SINGLE" | "MULTIPLE";
  difficulty: "EASY" | "MEDIUM" | "HARD";
  explanation: string;
  sourceUrl: string;
  sourceNote: string;
  verifiedAt: string;
  status: "DRAFT" | "IN_REVIEW" | "PUBLISHED" | "ARCHIVED";
  tags: string[];
  choices: Choice[];
  isMockExamEligible: boolean;
  mockExamWeight: number;
};
const input = "mt-1 h-11 w-full min-w-0 rounded-lg border bg-white px-3";
export function QuestionEditor({
  initial,
  certifications,
  categories,
  actorRole,
}: {
  initial: Data;
  certifications: { id: string; name: string }[];
  categories: { id: string; name: string; certificationId: string }[];
  actorRole: "EDITOR" | "ADMIN";
}) {
  const [data, setData] = useState(initial);
  const [state, action, pending] = useActionState(saveQuestionAction, {});
  const dirty = JSON.stringify(data) !== JSON.stringify(initial);
  useUnsavedChanges(dirty && !pending);
  useSaveShortcut("question-editor-form");
  const visibleCategories = categories.filter(
    (c) => c.certificationId === data.certificationId,
  );
  const updateChoice = (index: number, patch: Partial<Choice>) =>
    setData((d) => ({
      ...d,
      choices: d.choices.map((c, i) =>
        i === index
          ? { ...c, ...patch }
          : patch.isCorrect && d.questionType === "SINGLE"
            ? { ...c, isCorrect: false }
            : c,
      ),
    }));
  const move = (index: number, delta: number) =>
    setData((d) => {
      const choices = [...d.choices];
      const target = index + delta;
      if (target < 0 || target >= choices.length) return d;
      [choices[index], choices[target]] = [choices[target], choices[index]];
      return {
        ...d,
        choices: choices.map((c, i) => ({ ...c, sortOrder: i + 1 })),
      };
    });
  const correctCount = data.choices.filter((c) => c.isCorrect).length;
  const payload = {
    ...data,
    correctChoiceCount: correctCount,
    tags: data.tags.map((t) => t.trim()).filter(Boolean),
  };
  return (
    <form id="question-editor-form" action={action} className="space-y-6">
      <input type="hidden" name="id" value={data.id ?? ""} />
      <input type="hidden" name="payload" value={JSON.stringify(payload)} />
      <section className="grid gap-4 rounded-xl border bg-white p-4 sm:grid-cols-2">
        <label className="text-sm font-medium">
          資格
          <select
            className={input}
            value={data.certificationId}
            onChange={(e) =>
              setData({
                ...data,
                certificationId: e.target.value,
                categoryId: "",
              })
            }
            required
          >
            <option value="">選択</option>
            {certifications.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium">
          カテゴリ
          <select
            className={input}
            value={data.categoryId}
            onChange={(e) => setData({ ...data, categoryId: e.target.value })}
            required
          >
            <option value="">選択</option>
            {visibleCategories.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium sm:col-span-2">
          問題文
          <textarea
            className="mt-1 min-h-32 w-full rounded-lg border p-3"
            value={data.questionText}
            onChange={(e) => setData({ ...data, questionText: e.target.value })}
            required
          />
        </label>
        <label className="text-sm font-medium">
          形式
          <select
            className={input}
            value={data.questionType}
            onChange={(e) =>
              setData({
                ...data,
                questionType: e.target.value as Data["questionType"],
                choices: data.choices.map((c) => ({ ...c, isCorrect: false })),
              })
            }
          >
            <option value="SINGLE">単一選択</option>
            <option value="MULTIPLE">複数選択</option>
          </select>
        </label>
        <label className="text-sm font-medium">
          難易度
          <select
            className={input}
            value={data.difficulty}
            onChange={(e) =>
              setData({
                ...data,
                difficulty: e.target.value as Data["difficulty"],
              })
            }
          >
            <option value="EASY">易しい</option>
            <option value="MEDIUM">普通</option>
            <option value="HARD">難しい</option>
          </select>
        </label>
        <label className="text-sm font-medium">
          ステータス
          <select
            className={input}
            value={data.status}
            onChange={(e) =>
              setData({ ...data, status: e.target.value as Data["status"] })
            }
          >
            <option value="DRAFT">下書き</option>
            <option value="IN_REVIEW">レビュー待ち</option>
            {actorRole === "ADMIN" && <option value="PUBLISHED">公開</option>}
            {actorRole === "ADMIN" && (
              <option value="ARCHIVED">アーカイブ</option>
            )}
          </select>
        </label>
        <label className="text-sm font-medium">
          最終確認日
          <input
            className={input}
            type="date"
            value={data.verifiedAt}
            onChange={(e) => setData({ ...data, verifiedAt: e.target.value })}
          />
        </label>
        <label className="text-sm font-medium sm:col-span-2">
          総合解説
          <textarea
            className="mt-1 min-h-32 w-full rounded-lg border p-3"
            value={data.explanation}
            onChange={(e) => setData({ ...data, explanation: e.target.value })}
          />
        </label>
        <label className="text-sm font-medium">
          出典URL
          <input
            className={input}
            type="url"
            value={data.sourceUrl}
            onChange={(e) => setData({ ...data, sourceUrl: e.target.value })}
          />
        </label>
        <label className="text-sm font-medium">
          タグ（カンマ区切り）
          <input
            className={input}
            value={data.tags.join(",")}
            onChange={(e) =>
              setData({ ...data, tags: e.target.value.split(",") })
            }
          />
        </label>
        <label className="text-sm font-medium sm:col-span-2">
          出典メモ
          <textarea
            className="mt-1 min-h-24 w-full rounded-lg border p-3"
            value={data.sourceNote}
            onChange={(e) => setData({ ...data, sourceNote: e.target.value })}
          />
        </label>
        {actorRole === "ADMIN" && (
          <>
            <label className="flex min-h-11 items-center gap-2">
              <input
                type="checkbox"
                checked={data.isMockExamEligible}
                onChange={(event) =>
                  setData({
                    ...data,
                    isMockExamEligible: event.target.checked,
                  })
                }
              />
              公開・検証済みの場合に模試対象とする
            </label>
            <label className="text-sm font-medium">
              模試抽出weight
              <input
                className={input}
                type="number"
                min={1}
                max={100}
                value={data.mockExamWeight}
                onChange={(event) =>
                  setData({
                    ...data,
                    mockExamWeight: Number(event.target.value) || 1,
                  })
                }
              />
            </label>
          </>
        )}
      </section>
      <section>
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">選択肢</h2>
            <p className="text-sm text-gray-600">
              正解 {correctCount}件・2〜8件
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            className="h-11"
            disabled={data.choices.length >= 8}
            onClick={() =>
              setData({
                ...data,
                choices: [
                  ...data.choices,
                  {
                    choiceText: "",
                    isCorrect: false,
                    explanation: "",
                    sortOrder: data.choices.length + 1,
                  },
                ],
              })
            }
          >
            <Plus />
            追加
          </Button>
        </div>
        <div className="mt-3 space-y-3">
          {data.choices.map((choice, index) => (
            <article key={index} className="rounded-xl border bg-white p-4">
              <div className="flex items-center justify-between">
                <label className="flex min-h-11 items-center gap-2 font-medium">
                  <input
                    type={data.questionType === "SINGLE" ? "radio" : "checkbox"}
                    name="correct"
                    checked={choice.isCorrect}
                    onChange={() =>
                      updateChoice(index, { isCorrect: !choice.isCorrect })
                    }
                  />
                  正解
                </label>
                <div className="flex gap-1">
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    className="size-11"
                    onClick={() => move(index, -1)}
                  >
                    <ArrowUp />
                    <span className="sr-only">上へ</span>
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    className="size-11"
                    onClick={() => move(index, 1)}
                  >
                    <ArrowDown />
                    <span className="sr-only">下へ</span>
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="destructive"
                    className="size-11"
                    disabled={data.choices.length <= 2}
                    onClick={() =>
                      setData({
                        ...data,
                        choices: data.choices
                          .filter((_, i) => i !== index)
                          .map((c, i) => ({ ...c, sortOrder: i + 1 })),
                      })
                    }
                  >
                    <Trash2 />
                    <span className="sr-only">削除</span>
                  </Button>
                </div>
              </div>
              <label className="mt-2 block text-sm font-medium">
                選択肢 {index + 1}
                <textarea
                  className="mt-1 min-h-20 w-full rounded-lg border p-3"
                  value={choice.choiceText}
                  onChange={(e) =>
                    updateChoice(index, { choiceText: e.target.value })
                  }
                />
              </label>
              <label className="mt-3 block text-sm font-medium">
                選択肢別解説
                <textarea
                  className="mt-1 min-h-20 w-full rounded-lg border p-3"
                  value={choice.explanation}
                  onChange={(e) =>
                    updateChoice(index, { explanation: e.target.value })
                  }
                />
              </label>
            </article>
          ))}
        </div>
      </section>
      {state.error && <StatusMessage type="error">{state.error}</StatusMessage>}
      <Button className="h-12 w-full sm:w-auto sm:min-w-56" disabled={pending}>
        {pending ? "保存中…" : "問題を保存"}
      </Button>
    </form>
  );
}
