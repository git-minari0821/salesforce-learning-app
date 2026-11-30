import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ReviewSessionForm } from "@/features/review/review-session-form";
import { requireUser } from "@/lib/permissions";
import { listIncorrectQuestions } from "@/services/review-service";

export default async function ReviewPage() {
  const user = await requireUser();
  const questions = await listIncorrectQuestions(user.id);
  const groups = Map.groupBy(
    questions,
    ({ certification }) => certification.id,
  );
  const dateFormatter = new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    dateStyle: "medium",
    timeStyle: "short",
  });
  return (
    <main className="mx-auto w-full max-w-4xl min-w-0 flex-1 overflow-x-hidden px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex items-center gap-3">
        <RotateCcw className="size-7 text-amber-700" />
        <h1 className="text-2xl font-bold sm:text-3xl">間違えた問題</h1>
      </div>
      <p className="text-muted-foreground mt-2 text-sm">
        一度でも不正解になった問題が対象です（全期間・問題単位。公開中の問題のみ。あとで正解した問題も含みます）。
      </p>
      {questions.length > 0 && (
        <p className="mt-3 text-sm font-bold" data-testid="review-count">
          {questions.length}問
        </p>
      )}
      {questions.length ? (
        <div className="mt-8 space-y-10">
          {[...groups.values()].map((items) => {
            const certification = items[0].certification;
            return (
              <section key={certification.id}>
                <h2 className="mb-3 text-lg font-semibold">
                  {certification.name}
                </h2>
                <ReviewSessionForm
                  key={`INCORRECT-${certification.id}`}
                  certificationId={certification.id}
                  target="INCORRECT"
                  items={items.map((question) => ({
                    id: question.id,
                    text: question.questionText,
                    categoryName: question.category.name,
                    detail: `誤答${question.incorrectCount}回・最新${question.latestAnswer?.isCorrect ? "正解" : "不正解"}・${question.latestAnswer ? dateFormatter.format(question.latestAnswer.answeredAt) : ""}`,
                  }))}
                />
              </section>
            );
          })}
        </div>
      ) : (
        <section className="mt-8 rounded-xl border border-dashed p-8 text-center">
          <RotateCcw className="mx-auto size-8 text-gray-400" />
          <h2 className="mt-3 font-semibold">間違えた問題はありません</h2>
          <p className="text-muted-foreground mt-2 text-sm">
            問題演習を進めると、復習対象がここに表示されます。
          </p>
          <Button className="mt-5" render={<Link href="/certifications" />}>
            学習を始める
          </Button>
        </section>
      )}
    </main>
  );
}
