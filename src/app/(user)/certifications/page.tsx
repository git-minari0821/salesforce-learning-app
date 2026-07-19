import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/permissions";
import { listPublishedCertifications } from "@/repositories/certification-repository";

export default async function CertificationsPage() {
  const user = await requireUser();
  const certifications = await listPublishedCertifications(user.id);
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12 sm:px-6">
      <div className="mb-8">
        <p className="font-medium text-sky-700">学習コース</p>
        <h1 className="mt-2 text-3xl font-bold">資格一覧</h1>
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        {certifications.map((certification) => {
          const progress = certification.publishedQuestionCount
            ? Math.round(
                (certification.answeredQuestionCount /
                  certification.publishedQuestionCount) *
                  100,
              )
            : 0;
          return (
            <article
              key={certification.id}
              className="rounded-xl border bg-white p-6 shadow-sm"
            >
              <BookOpen className="size-6 text-sky-700" aria-hidden="true" />
              <h2 className="mt-4 text-xl font-semibold">
                {certification.name}
              </h2>
              <p className="text-muted-foreground mt-2 min-h-12 text-sm">
                {certification.description}
              </p>
              <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-muted-foreground">公開問題</dt>
                  <dd className="mt-1 text-lg font-semibold">
                    {certification.publishedQuestionCount}問
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">学習進捗</dt>
                  <dd className="mt-1 text-lg font-semibold">{progress}%</dd>
                </div>
              </dl>
              <Button
                className="mt-6"
                render={<Link href={`/certifications/${certification.id}`} />}
              >
                学習を始める <ArrowRight />
              </Button>
            </article>
          );
        })}
      </div>
      {!certifications.length && (
        <p className="rounded-xl border p-8 text-center text-gray-500">
          公開中の資格はありません。
        </p>
      )}
    </main>
  );
}
