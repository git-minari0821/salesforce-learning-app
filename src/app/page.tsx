import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CalendarDays,
  RefreshCw,
  ShieldCheck,
  Trophy,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getActiveActor } from "@/lib/permissions";
import {
  formatPublicCount,
  getPublicLearningStats,
} from "@/services/public-stats-service";
import { FaqSection } from "@/components/marketing/faq-section";
import { APP_NAME, SUPPORTED_VENDORS_TEXT } from "@/lib/brand";
import { createPublicMetadata } from "@/lib/seo";

export const metadata: Metadata = createPublicMetadata({
  title: `${APP_NAME} | IT資格学習を、もっと効率的に`,
  description: `オリジナル問題、模試、復習、学習分析を一つにまとめた、${SUPPORTED_VENDORS_TEXT}のIT資格学習サービスです。`,
  path: "/",
});

const features = [
  [BookOpen, "通常演習", "資格・カテゴリ・難易度を選んで学習"],
  [Trophy, "本番形式の模試", "公開済み問題から試験形式で出題"],
  [RefreshCw, "正解するまで復習", "間違えた問題を定着するまで反復"],
  [BarChart3, "弱点分析", "カテゴリ別の正答率と定着度を可視化"],
  [CalendarDays, "学習カレンダー", "毎日の積み重ねと連続学習を確認"],
  [ShieldCheck, "レビュー済み問題", "独立レビューを通過したオリジナル教材"],
] as const;

/** 「3,500問以上」のように、問題数は100問単位で切り捨てて表示する。 */
function roundDownToHundreds(value: number) {
  return value >= 100 ? Math.floor(value / 100) * 100 : value;
}

export default async function Home() {
  const [actor, publicStats] = await Promise.all([
    getActiveActor(),
    getPublicLearningStats(),
  ]);

  return (
    <main className="flex-1 overflow-x-hidden bg-white">
      <section className="bg-[radial-gradient(circle_at_top_right,#dbeafe,transparent_42%),linear-gradient(to_bottom,#f8fbff,#fff)] px-4 py-20 sm:py-28">
        <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1.15fr_.85fr]">
          <div>
            <p className="font-bold tracking-widest text-blue-700 uppercase">
              IT Certification Learning
            </p>
            <h1 className="mt-4 text-4xl font-black tracking-tight text-slate-950 sm:text-6xl">
              IT資格学習を、
              <br />
              もっと効率的に。
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">
              {SUPPORTED_VENDORS_TEXT}の
              {formatPublicCount(publicStats.publishedCertificationCount)}
              資格・
              {formatPublicCount(
                roundDownToHundreds(publicStats.publishedQuestionCount),
              )}
              問以上。公式試験範囲を参考に作成したオリジナル問題、模試、復習、学習分析を一つのサービスで利用できます。
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "min-h-11 bg-blue-700 px-6",
                )}
                href={actor ? "/dashboard" : "/login"}
              >
                {actor ? "ダッシュボードへ" : "無料で始める"} <ArrowRight />
              </Link>
              <Link
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "min-h-11 px-6",
                )}
                href="/pricing"
              >
                料金プランを見る
              </Link>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 rounded-3xl border bg-white/90 p-5 shadow-xl shadow-blue-100">
            {[
              [
                formatPublicCount(publicStats.publishedCertificationCount),
                "公開資格",
              ],
              [
                formatPublicCount(publicStats.publishedQuestionCount),
                "公開問題",
              ],
              [
                formatPublicCount(
                  publicStats.mockExamEnabledCertificationCount,
                ),
                "模試対応資格",
              ],
              ["0円", "無料で開始"],
            ].map(([value, label]) => (
              <div className="rounded-2xl bg-slate-50 p-5" key={label}>
                <p className="text-2xl font-black text-blue-700">{value}</p>
                <p className="mt-1 text-sm text-slate-600">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="max-w-2xl">
          <p className="font-bold text-blue-700">学習を一つの場所に</p>
          <h2 className="mt-2 text-3xl font-black">
            合格までの行動が、迷わず分かる
          </h2>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(([Icon, title, description]) => (
            <article
              className="rounded-2xl border bg-white p-6 shadow-sm"
              key={title}
            >
              <Icon className="size-6 text-blue-700" aria-hidden="true" />
              <h3 className="mt-4 font-bold">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                {description}
              </p>
            </article>
          ))}
        </div>
      </section>
      <section className="bg-slate-50 px-4 py-16 text-center">
        <h2 className="text-3xl font-black">
          まずは各ベンダーの入門資格から無料で
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-slate-600">
          現在公開中の資格を確認し、自分に合った学習を始められます。
        </p>
        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            className={cn(
              buttonVariants({ size: "lg" }),
              "min-h-11 bg-blue-700",
            )}
            href="/certifications"
          >
            対応資格を見る
          </Link>
          <Link
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "min-h-11",
            )}
            href="/pricing"
          >
            FreeとProを比較
          </Link>
        </div>
      </section>
      <section className="mx-auto max-w-4xl px-4 py-12 text-sm leading-7 text-slate-600">
        <h2 className="font-bold text-slate-900">ご利用前に</h2>
        <p className="mt-2">
          本サービスは{SUPPORTED_VENDORS_TEXT}
          各資格の提供元とは無関係の非公式学習サービスです。実際の試験問題や試験ダンプは掲載せず、合格を保証するものではありません。AI生成を含む問題は独立レビューを行っていますが、最終確認には各資格の公式資料をご利用ください。
        </p>
      </section>
      <FaqSection />
    </main>
  );
}
