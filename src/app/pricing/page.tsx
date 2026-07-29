import type { Metadata } from "next";
import { PlanCard } from "@/components/marketing/plan-card";
import { BillingAction } from "@/features/billing/billing-action";
import { planFeatures } from "@/lib/billing";
import { getActiveActor } from "@/lib/permissions";
import { getStripeSandboxConfig } from "@/lib/stripe-config";
import { getSubscriptionStatus } from "@/services/stripe-billing-service";
import {
  formatPublicCount,
  getPublicLearningStats,
} from "@/services/public-stats-service";
import { createPublicMetadata } from "@/lib/seo";
import { TrackOnMount } from "@/components/analytics/track-on-mount";
import { Breadcrumb } from "@/components/marketing/breadcrumb";

export const metadata: Metadata = createPublicMetadata({
  title: "料金プラン",
  description:
    "Salesforce資格学習サービスのFreeプランとProプランを比較できます。",
  path: "/pricing",
});
const comparison = (
  certificationCount: string,
  questionCount: string,
  mockCount: string,
) =>
  [
    ["利用可能資格", "Administrator", `公開中の全${certificationCount}資格`],
    ["問題数", "Administrator公開問題", `全${questionCount}問`],
    ["通常演習・模試", "Administrator", `全${mockCount}資格で模試対応`],
    ["正解するまで復習", "利用可能", "利用可能"],
    ["弱点集中", "基本機能", "全資格"],
    ["学習履歴・ヒートマップ", "利用可能", "利用可能"],
    ["AI質問", "月3回予定", "月50回予定"],
    ["今後追加される資格", "—", "利用可能予定"],
  ] as const;

export default async function PricingPage() {
  const [publicStats, actor] = await Promise.all([
    getPublicLearningStats(),
    getActiveActor(),
  ]);
  const subscription = actor ? await getSubscriptionStatus(actor.id) : null;
  const billingAction = !actor
    ? "LOGIN"
    : subscription &&
        ["ACTIVE", "TRIALING", "PAST_DUE", "UNPAID", "PAUSED"].includes(
          subscription.status,
        )
      ? "PORTAL"
      : "CHECKOUT";
  const rows = comparison(
    formatPublicCount(publicStats.publishedCertificationCount),
    formatPublicCount(publicStats.publishedQuestionCount),
    formatPublicCount(publicStats.mockExamEnabledCertificationCount),
  );
  return (
    <main className="flex-1 bg-slate-50 px-4 py-14 sm:py-20">
      <TrackOnMount event="view_pricing" />
      <div className="mx-auto max-w-5xl">
        <Breadcrumb
          items={[
            { name: "ホーム", path: "/" },
            { name: "料金プラン", path: "/pricing" },
          ]}
        />
        <div className="text-center">
          <p className="font-bold text-blue-700">Simple pricing</p>
          <h1 className="mt-2 text-4xl font-black">
            学習スタイルに合うプランを
          </h1>
          <p className="mt-4 text-slate-600">
            現在は課金準備中です。既存ユーザーの利用は制限されません。
          </p>
        </div>
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <PlanCard name="Free" price="¥0" features={planFeatures.FREE} />
          <PlanCard
            name="Pro"
            price="¥980"
            features={planFeatures.PRO}
            recommended
            footer={
              <BillingAction
                action={billingAction}
                configured={Boolean(getStripeSandboxConfig())}
              />
            }
          />
        </div>
        <p className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-center text-sm font-semibold text-amber-900">
          Stripeサンドボックス（テスト環境）です。実際の請求は発生しません。
        </p>
        <section className="mt-12 rounded-3xl border bg-white p-5 shadow-sm sm:p-8">
          <h2 className="text-2xl font-bold">機能比較</h2>
          <div className="mt-5 space-y-3">
            {rows.map(([label, free, pro]) => (
              <div
                className="grid gap-2 rounded-xl bg-slate-50 p-4 sm:grid-cols-[1.4fr_1fr_1fr]"
                key={label}
              >
                <strong>{label}</strong>
                <span>
                  <span className="mr-2 text-xs font-bold text-slate-500 sm:hidden">
                    FREE
                  </span>
                  {free}
                </span>
                <span className="text-blue-800">
                  <span className="mr-2 text-xs font-bold sm:hidden">PRO</span>
                  {pro}
                </span>
              </div>
            ))}
          </div>
        </section>
        <section className="mt-12">
          <h2 className="text-2xl font-bold">よくある質問</h2>
          <div className="mt-4 space-y-3">
            {[
              [
                "Freeでは何が使えますか？",
                "Administratorの演習・模試、復習、履歴、学習分析を提供する予定です。",
              ],
              [
                "Proは自動更新ですか？",
                "月額自動更新を予定していますが、現在は決済準備中で課金されません。",
              ],
              [
                "解約や返金はできますか？",
                "正式提供開始前に利用規約と特商法表記で条件をご案内します。",
              ],
              [
                "公式サービスですか？",
                "いいえ。Salesforce公式とは無関係の非公式学習サービスです。",
              ],
              [
                "合格は保証されますか？",
                "学習支援サービスであり、試験合格を保証するものではありません。",
              ],
            ].map(([q, a]) => (
              <details className="rounded-xl border bg-white p-4" key={q}>
                <summary className="min-h-11 cursor-pointer font-bold">
                  {q}
                </summary>
                <p className="pt-3 text-sm leading-6 text-slate-600">{a}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
