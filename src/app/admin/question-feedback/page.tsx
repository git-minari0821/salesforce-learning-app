import { updateFeedbackStatusAction } from "@/app/admin/actions";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/lib/permissions";
import { listQuestionFeedbacks } from "@/services/question-feedback-service";

const reasonLabels: Record<string, string> = {
  POSSIBLE_WRONG_ANSWER: "正解に疑問",
  UNCLEAR_EXPLANATION: "解説が不明瞭",
  AMBIGUOUS_QUESTION: "問題文が曖昧",
  UNNATURAL_CHOICES: "選択肢が不自然",
  POSSIBLY_OUTDATED: "情報が古い可能性",
  DUPLICATE: "重複",
  OTHER: "その他",
};

export default async function QuestionFeedbackAdminPage() {
  await requireAdmin();
  const items = await listQuestionFeedbacks();
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 overflow-x-hidden px-4 py-8 sm:px-6">
      <p className="text-sm font-bold text-blue-700">QUALITY OPERATIONS</p>
      <h1 className="mt-2 text-3xl font-bold">問題フィードバック</h1>
      <p className="mt-3 text-sm leading-6 text-slate-600">
        報告は問題を自動で非公開にしません。内容を確認して状態を更新してください。
      </p>
      {!items.length ? (
        <div className="mt-6">
          <EmptyState
            title="報告はありません"
            description="受験者からの報告が届くとここに表示されます。"
          />
        </div>
      ) : (
        <div className="mt-6 grid gap-4">
          {items.map((item) => (
            <article
              key={item.id}
              className="min-w-0 rounded-2xl border bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-900">
                  {reasonLabels[item.reason]}
                </span>
                <span className="text-xs font-semibold text-slate-600">
                  状態: {item.status}
                </span>
              </div>
              <p className="mt-3 text-xs font-semibold text-blue-800">
                {item.question.certification.name}
              </p>
              <p className="mt-2 line-clamp-3 text-sm leading-6">
                {item.question.questionText}
              </p>
              {item.comment && (
                <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm">
                  {item.comment}
                </p>
              )}
              <form
                action={updateFeedbackStatusAction}
                className="mt-4 grid gap-2 sm:grid-cols-[12rem_1fr_auto]"
              >
                <input type="hidden" name="feedbackId" value={item.id} />
                <select
                  name="status"
                  defaultValue={item.status}
                  className="min-h-11 rounded-lg border px-3"
                >
                  {["PENDING", "INVESTIGATING", "RESOLVED", "REJECTED"].map(
                    (status) => (
                      <option key={status}>{status}</option>
                    ),
                  )}
                </select>
                <input
                  name="note"
                  maxLength={500}
                  className="min-h-11 rounded-lg border px-3"
                  placeholder="対応メモ（任意）"
                />
                <Button className="min-h-11">更新</Button>
              </form>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
