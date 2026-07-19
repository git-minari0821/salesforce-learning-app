import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/permissions";
import { getPublishedCertificationDetail } from "@/repositories/certification-repository";

export default async function CertificationDetailPage({
  params,
}: {
  params: Promise<{ certificationId: string }>;
}) {
  const user = await requireUser();
  const { certificationId } = await params;
  const certification = await getPublishedCertificationDetail(
    certificationId,
    user.id,
  );
  if (!certification) notFound();
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12 sm:px-6">
      <Link
        href="/certifications"
        className="text-sm text-sky-700 hover:underline"
      >
        ← 資格一覧
      </Link>
      <div className="mt-6 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-bold">{certification.name}</h1>
          <p className="text-muted-foreground mt-3">
            {certification.description}
          </p>
        </div>
        <Button
          size="lg"
          render={
            <Link
              href={`/practice/setup?certificationId=${certification.id}`}
            />
          }
        >
          全分野で演習 <ArrowRight />
        </Button>
      </div>
      <section className="mt-10">
        <h2 className="text-xl font-semibold">カテゴリ</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {certification.categories.map((category) => (
            <article
              key={category.id}
              className="rounded-xl border bg-white p-5"
            >
              <h3 className="font-semibold">{category.name}</h3>
              <div className="text-muted-foreground mt-3 flex gap-6 text-sm">
                <span>{category.publishedQuestionCount}問</span>
                <span>
                  正答率{" "}
                  {category.accuracy === null
                    ? "未回答"
                    : `${category.accuracy}%`}
                </span>
              </div>
              <Button
                className="mt-5"
                variant="outline"
                render={
                  <Link
                    href={`/practice/setup?certificationId=${certification.id}&categoryId=${category.id}`}
                  />
                }
              >
                このカテゴリで演習
              </Button>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
