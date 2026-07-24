import Link from "next/link";
import { requireAdmin } from "@/lib/permissions";
import { db } from "@/lib/db";
import { Phase22ReviewList } from "@/features/admin/phase22-review-list";
import { phase22CandidateIds } from "@/data/phase22-review-candidates";

const manualReviewSample = [
  { id: "cmrrus8mz00a594rdu624ye6u", verdict: "採用可能" },
  { id: "cmrruxkp000jp94rdjb4oyyo1", verdict: "採用可能" },
  { id: "cmrruv0ch00ea94rdi42qjvav", verdict: "採用可能" },
  { id: "cmrruu25o00ct94rdhrte9qqn", verdict: "採用可能" },
  { id: "cmrruxkxd00jv94rd3y35r89v", verdict: "採用可能" },
  { id: "cmrrup6lg002b94rdf0u845ta", verdict: "採用可能" },
  { id: "cmrruu3cl00dq94rdeu8lfvmb", verdict: "採用可能" },
  { id: "cmrruu1ev00c894rdnrmdqvbl", verdict: "採用可能" },
  {
    id: "cmrrurhq4006s94rddzsickhm",
    verdict: "要修正",
    note: "Omni-Channelのサービスチャネル、キュー、ルーティング設定の関係を正確な表現へ修正する。",
  },
  { id: "cmrrut1vh00bu94rdvqbrkhdt", verdict: "採用可能" },
  { id: "cmrruv0uh00en94rdclb6anr1", verdict: "採用可能" },
  {
    id: "cmrruxjee00iq94rdxbzw7bc7",
    verdict: "要修正",
    note: "同一レコード更新と関連タスク作成を一つのFlowで扱う設計の効率性・再帰リスクを明確化する。",
  },
  { id: "cmrruriaa007794rdwdxq82xs", verdict: "採用可能" },
  { id: "cmrrupvf8004794rd1fnhg0qz", verdict: "採用可能" },
  { id: "cmrrupwa7004t94rd536sm4mq", verdict: "採用可能" },
  { id: "cmrrupvpd004e94rdiuh1ubk3", verdict: "採用可能" },
  { id: "cmrrup7fj002x94rd7wnvd1ye", verdict: "採用可能" },
  { id: "cmrruvydr00g994rdtbmm7qdp", verdict: "採用可能" },
  {
    id: "cmrrup74n002p94rdraa7yj28",
    verdict: "要修正",
    note: "項目変更を確実に禁止する要件にはページレイアウトではなく入力規則を正解候補として扱う。",
  },
  { id: "cmrruoedg001n94rd9r3ic9mh", verdict: "採用可能" },
] as const;

export default async function Phase20Page() {
  await requireAdmin();
  const [batch, reviewedQuestions] = await Promise.all([
    db.questionGenerationBatch.findFirst({
      orderBy: { createdAt: "desc" },
      include: {
        certification: { select: { name: true } },
        units: { orderBy: { batchNumber: "asc" } },
        calls: { orderBy: { callNumber: "asc" } },
        questions: {
          select: {
            id: true,
            version: true,
            questionText: true,
            questionType: true,
            correctChoiceCount: true,
            explanation: true,
            generatedAt: true,
            difficulty: true,
            qualityScore: true,
            aiModel: true,
            generationBatchNumber: true,
            aiQualityReviewStatus: true,
            manualReviewStatus: true,
            manualReviewNote: true,
            status: true,
            verifiedAt: true,
            isMockExamEligible: true,
            category: { select: { name: true } },
            choices: {
              orderBy: { sortOrder: "asc" },
              select: {
                id: true,
                choiceText: true,
                isCorrect: true,
                explanation: true,
              },
            },
          },
          orderBy: { createdAt: "desc" },
        },
      },
    }),
    db.question.findMany({
      where: { id: { in: manualReviewSample.map(({ id }) => id) } },
      select: {
        id: true,
        questionText: true,
        qualityScore: true,
        difficulty: true,
        category: { select: { name: true } },
      },
    }),
  ]);
  const reviewedQuestionMap = new Map(
    reviewedQuestions.map((question) => [question.id, question]),
  );
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold">Phase20 Administrator問題生成</h1>
      <p className="mt-2 text-sm text-gray-600">
        実行は承認済みCLIだけから行います。ここでは進捗と品質結果を確認できます。
      </p>
      {!batch ? (
        <div className="mt-6 rounded-xl border border-dashed p-6 text-sm">
          生成バッチはまだありません。
        </div>
      ) : (
        <>
          <section className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              ["状態", batch.status],
              ["採用", `${batch.acceptedCount}/${batch.targetCount}`],
              ["API", `${batch.apiCallCount}/${batch.maxApiCalls}`],
              [
                "推定費用",
                `$${(batch.estimatedCostMicrosUsd / 1_000_000).toFixed(4)}`,
              ],
              ["入力token", batch.inputTokens],
              ["出力token", batch.outputTokens],
              ["不合格", batch.rejectedCount],
              ["重複除外", batch.duplicateCount],
            ].map(([label, value]) => (
              <div
                key={String(label)}
                className="min-w-0 rounded-xl border bg-white p-4"
              >
                <p className="text-xs text-gray-600">{label}</p>
                <p className="mt-1 font-semibold break-words">{value}</p>
              </div>
            ))}
          </section>
          <section className="mt-8">
            <h2 className="font-semibold">バッチ進捗</h2>
            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {batch.units.map((unit) => (
                <div
                  key={unit.id}
                  className="rounded-lg border bg-white p-3 text-sm"
                >
                  <strong>#{unit.batchNumber}</strong> {unit.status}
                  <p className="mt-1 text-gray-600">
                    採用 {unit.acceptedCount} / 不合格 {unit.rejectedCount}
                  </p>
                </div>
              ))}
            </div>
          </section>
          <Phase22ReviewList
            questions={batch.questions.map((question) => ({
              id: question.id,
              version: question.version,
              questionText: question.questionText,
              questionType: question.questionType,
              correctChoiceCount: question.correctChoiceCount,
              difficulty: question.difficulty,
              explanation: question.explanation,
              qualityScore: question.qualityScore,
              aiQualityReviewStatus: question.aiQualityReviewStatus,
              manualReviewStatus: question.manualReviewStatus,
              manualReviewNote: question.manualReviewNote,
              status: question.status,
              verifiedAt: question.verifiedAt?.toISOString() ?? null,
              isMockExamEligible: question.isMockExamEligible,
              categoryName: question.category.name,
              isCandidate: phase22CandidateIds.includes(
                question.id as (typeof phase22CandidateIds)[number],
              ),
              choices: question.choices,
            }))}
          />
          <section className="mt-8">
            <h2 className="font-semibold">採用済みDRAFT</h2>
            <div className="mt-3 space-y-2">
              {batch.questions.map((question) => (
                <div
                  key={question.id}
                  className="min-w-0 rounded-lg border bg-white p-3 text-sm"
                >
                  <p className="font-medium break-words">
                    #{question.generationBatchNumber} {question.category.name}
                  </p>
                  <p className="mt-1 text-gray-600">
                    {question.difficulty}・品質 {question.qualityScore}・
                    {question.aiQualityReviewStatus}・{question.aiModel}
                  </p>
                </div>
              ))}
            </div>
          </section>
          <section className="mt-8">
            <h2 className="font-semibold">管理者ランダム20問レビュー</h2>
            <p className="mt-1 text-sm text-gray-600">
              採用可能17問・要修正3問。ステータス、検証日、模試対象は変更していません。
            </p>
            <div className="mt-3 space-y-2">
              {manualReviewSample.map((review, index) => {
                const question = reviewedQuestionMap.get(review.id);
                if (!question) return null;
                return (
                  <article
                    key={review.id}
                    className="min-w-0 rounded-lg border bg-white p-3 text-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold">
                        #{index + 1} {review.verdict}
                      </p>
                      <Link
                        href={`/admin/questions/${review.id}/edit`}
                        className="inline-flex min-h-11 items-center rounded-lg border px-3 font-medium hover:bg-gray-50 focus-visible:outline-2"
                      >
                        問題を確認
                      </Link>
                    </div>
                    <p className="mt-1 break-words text-gray-700">
                      {question.questionText}
                    </p>
                    <p className="mt-1 text-xs text-gray-600">
                      {question.category.name}・{question.difficulty}・AI品質
                      {question.qualityScore ?? "未設定"}
                    </p>
                    {"note" in review && (
                      <p className="mt-2 rounded-md bg-amber-50 p-2 text-amber-950">
                        修正案: {review.note}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        </>
      )}
    </main>
  );
}
