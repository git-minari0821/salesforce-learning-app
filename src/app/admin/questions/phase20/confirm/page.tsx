import { notFound } from "next/navigation";
import { publishPhase22QuestionsAction } from "@/app/admin/actions";
import { ConfirmSubmitButton } from "@/features/admin/confirm-submit-button";
import { requireAdmin } from "@/lib/permissions";
import { db } from "@/lib/db";
import {
  PHASE22_ADMINISTRATOR_SLUG,
  phase22CandidateIds,
} from "@/data/phase22-review-candidates";

export default async function Phase22PublishConfirmationPage({
  searchParams,
}: {
  searchParams: Promise<{ ids?: string }>;
}) {
  await requireAdmin();
  const { ids } = await searchParams;
  const requestedIds = [
    ...new Set(
      (ids ?? "")
        .split(",")
        .map((id) => id.trim())
        .filter(Boolean),
    ),
  ];
  const candidateSet = new Set<string>(phase22CandidateIds);
  if (
    !requestedIds.length ||
    requestedIds.length > 97 ||
    requestedIds.some((id) => !candidateSet.has(id))
  )
    notFound();

  const questions = await db.question.findMany({
    where: {
      id: { in: requestedIds },
      certification: { slug: PHASE22_ADMINISTRATOR_SLUG },
      generationBatchId: { not: null },
      status: "DRAFT",
      manualReviewStatus: "ACCEPTED",
      aiQualityReviewStatus: "PASSED",
      deletedAt: null,
    },
    orderBy: [{ category: { sortOrder: "asc" } }, { id: "asc" }],
    select: {
      id: true,
      version: true,
      questionText: true,
      difficulty: true,
      category: { select: { name: true } },
    },
  });
  if (questions.length !== requestedIds.length) notFound();

  const payload = JSON.stringify({
    items: questions.map(({ id, version }) => ({
      questionId: id,
      version,
    })),
  });
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 overflow-x-hidden px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold">採用問題の公開確認</h1>
      <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6">
        確定すると、下記の明示された{questions.length}問だけをPUBLISHED、
        検証済み、模試対象へ変更します。問題本文と選択肢は変更しません。
      </div>
      <ol className="mt-6 space-y-2">
        {questions.map((question, index) => (
          <li key={question.id} className="rounded-lg border bg-white p-3">
            <p className="font-medium break-words">
              {index + 1}. {question.questionText}
            </p>
            <p className="mt-1 text-xs text-gray-600">
              {question.category.name}・{question.difficulty}
            </p>
          </li>
        ))}
      </ol>
      <form action={publishPhase22QuestionsAction} className="mt-6">
        <input type="hidden" name="payload" value={payload} />
        <ConfirmSubmitButton label={`${questions.length}問を採用して公開`} />
      </form>
    </main>
  );
}
