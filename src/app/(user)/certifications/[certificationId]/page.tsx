import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowUpRight,
  BookOpen,
  CircleX,
  RotateCcw,
  Target,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { isFreePlanCertification } from "@/lib/billing";
import { buildCertificationActions } from "@/features/certifications/certification-actions";
import { certificationProgressPercent } from "@/features/certifications/certification-progress";
import { auth } from "@/auth";
import { getPublishedCertificationDetail } from "@/repositories/certification-repository";
import { Breadcrumb } from "@/components/marketing/breadcrumb";
import { createPublicMetadata } from "@/lib/seo";
import { TrackOnMount } from "@/components/analytics/track-on-mount";

const ACTION_ICONS = {
  practice: BookOpen,
  review: RotateCcw,
  incorrect: CircleX,
  mock: Target,
} as const;

type Props = {
  params: Promise<{ certificationId: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { certificationId } = await params;
  const certification = await getPublishedCertificationDetail(certificationId);
  if (!certification) {
    return { title: "資格が見つかりません", robots: { index: false } };
  }
  return createPublicMetadata({
    title: `${certification.name} 問題演習・模試`,
    description:
      certification.description ||
      `${certification.name}の問題演習、復習、模試、試験対策情報を確認できます。`,
    path: `/certifications/${certification.id}`,
  });
}

export default async function CertificationDetailPage({ params }: Props) {
  const session = await auth();
  const { certificationId } = await params;
  const certification = await getPublishedCertificationDetail(
    certificationId,
    session?.user?.id,
  );
  if (!certification) notFound();
  const isAuthenticated = Boolean(session?.user?.id);
  const free = isFreePlanCertification(certification.slug);
  const { publishedQuestionCount } = certification;
  const progress = certificationProgressPercent(certification);
  const actions = buildCertificationActions({
    certificationId: certification.id,
    isAuthenticated,
    mockExamEnabled: certification.mockExamEnabled,
    hasQuestions: publishedQuestionCount > 0,
  });
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12 sm:px-6">
      <TrackOnMount
        event="view_certification"
        parameters={{ certification_slug: certification.slug }}
      />
      <Breadcrumb
        items={[
          { name: "ホーム", path: "/" },
          { name: "資格一覧", path: "/certifications" },
          {
            name: certification.name,
            path: `/certifications/${certification.id}`,
          },
        ]}
      />
      <div className="mt-6">
        <div className="flex flex-wrap gap-1.5 text-xs font-bold">
          <span className="rounded-full bg-sky-50 px-3 py-1 text-sky-800">
            {certification.portalCategory}
          </span>
          <span
            className={
              free
                ? "rounded-full bg-emerald-50 px-3 py-1 text-emerald-800"
                : "rounded-full bg-violet-50 px-3 py-1 text-violet-800"
            }
          >
            {free ? "Free予定" : "Pro予定"}
          </span>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-700">
            {publishedQuestionCount}問
          </span>
          {isAuthenticated && (
            <span className="rounded-full bg-blue-50 px-3 py-1 text-blue-800">
              学習進捗 {progress}%
            </span>
          )}
        </div>
        <h1 className="mt-3 text-3xl font-bold break-words">
          {certification.name}
        </h1>
        {certification.japaneseName &&
          certification.japaneseName !== certification.name && (
            <p className="mt-1 text-base font-medium break-words text-slate-600">
              {certification.japaneseName}
            </p>
          )}
        {certification.description && (
          <p className="text-muted-foreground mt-3 max-w-3xl leading-7">
            {certification.description}
          </p>
        )}
      </div>
      <section
        className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        aria-labelledby="certification-actions"
      >
        <h2 id="certification-actions" className="text-lg font-bold">
          学習をはじめる
        </h2>
        <div
          className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4"
          data-testid="certification-actions"
        >
          {actions.map((action) => {
            const Icon = ACTION_ICONS[action.key];
            return action.disabled ? (
              <span
                key={action.key}
                aria-disabled="true"
                className={buttonVariants({
                  variant: "outline",
                  className:
                    "pointer-events-none min-h-11 w-full gap-1 opacity-50",
                })}
              >
                <Icon className="size-4" />
                {action.label}
                {action.key === "mock" && "（準備中）"}
              </span>
            ) : (
              <Link
                key={action.key}
                href={action.href}
                className={buttonVariants({
                  variant: action.key === "practice" ? "default" : "outline",
                  className: "min-h-11 w-full gap-1",
                })}
              >
                <Icon className="size-4" />
                {action.label}
              </Link>
            );
          })}
        </div>
        {(certification.officialUrl || certification.trailheadUrl) && (
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">
            {certification.officialUrl && (
              <a
                href={certification.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1 text-blue-700 hover:underline"
              >
                公式試験ガイド <ArrowUpRight className="size-4" />
              </a>
            )}
            {certification.trailheadUrl && (
              <a
                href={certification.trailheadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1 text-blue-700 hover:underline"
              >
                Trailhead <ArrowUpRight className="size-4" />
              </a>
            )}
          </div>
        )}
      </section>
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
