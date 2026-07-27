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
      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-bold">資格情報</h2>
        <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-slate-500">難易度</dt>
            <dd className="mt-1 font-bold text-amber-500">
              {"★".repeat(certification.difficultyLevel ?? 0)}
              {"☆".repeat(5 - (certification.difficultyLevel ?? 0))}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">推奨学習時間</dt>
            <dd className="mt-1 font-bold">
              {certification.recommendedStudyHoursMin &&
              certification.recommendedStudyHoursMax
                ? `${certification.recommendedStudyHoursMin}〜${certification.recommendedStudyHoursMax}時間`
                : "未設定"}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">前提資格</dt>
            <dd className="mt-1 font-bold">
              {certification.prerequisiteText ?? "なし"}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">試験形式</dt>
            <dd className="mt-1 font-bold">
              {certification.examQuestionCount ?? "—"}問・
              {certification.examDurationMinutes ?? "—"}分・
              {certification.passingScorePercent ?? "—"}%
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">カテゴリ数</dt>
            <dd className="mt-1 font-bold">
              {certification.categories.length}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">対応Release</dt>
            <dd className="mt-1 font-bold">
              {certification.releaseName ?? "未設定"}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">最終確認日</dt>
            <dd className="mt-1 font-bold">
              {certification.outlineVerifiedAt?.toLocaleDateString("ja-JP") ??
                "未確認"}
            </dd>
          </div>
        </dl>
      </section>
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
