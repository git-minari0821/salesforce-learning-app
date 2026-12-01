import type { Metadata } from "next";
import { PlanCard } from "@/components/marketing/plan-card";
import { BillingAction } from "@/features/billing/billing-action";
import { FREE_PLAN_CERTIFICATION_LABEL, planFeatures } from "@/lib/billing";
import { getPlanStatusDisplay } from "@/lib/plan-status-display";
import { getActiveActor } from "@/lib/permissions";
import { getStripeSandboxConfig } from "@/lib/stripe-config";
import { getSubscriptionStatus } from "@/services/stripe-billing-service";
import {
  formatPublicCount,
  getPublicLearningStats,
} from "@/services/public-stats-service";
import { APP_NAME, createPublicMetadata } from "@/lib/seo";
import { TrackOnMount } from "@/components/analytics/track-on-mount";
import { Breadcrumb } from "@/components/marketing/breadcrumb";

export const metadata: Metadata = createPublicMetadata({
  title: "料金プラン",
  description: `${APP_NAME}（IT資格学習サービス）のFreeプランとProプランを比較できます。`,
  path: "/pricing",
});
const comparison = (
  certificationCount: string,
  questionCount: string,
  mockCount: string,
) =>
  [
    [
      "利用可能資格",
      `各ベンダーの入門資格（${FREE_PLAN_CERTIFICATION_LABEL}）`,
      `公開中の全${certificationCount}資格`,
    ],
    ["問題数", "入門資格の公開問題", `全${questionCount}問`],
    ["通常演習・模試", "入門資格", `全${mockCount}資格で模試対応`],
    ["正解するまで復習", "利用可能", "利用可能"],
    ["弱点集中", "基本機能", "全資格"],
    ["学習履歴・ヒートマップ", "利用可能", "利用可能"],
    ["学習分析・試験Readyスコア", "利用可能", "全資格"],
    ["今後追加される資格", "—", "利用可能予定"],
  ] as const;

export default async function PricingPage() {
  const [publicStats, actor] = await Promise.all([
    getPublicLearningStats(),
    getActiveActor(),
  ]);
  const subscription = actor ? await getSubscriptionStatus(actor.id) : null;
  // アカウントページと同じ判定・文言を使う（src/lib/plan-status-display.ts）
  const plan = getPlanStatusDisplay(subscription);
  const billingAction = actor ? plan.action : "LOGIN";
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
        </div>
        <section
          aria-labelledby="pricing-status"
          className="mx-auto mt-8 max-w-3xl rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-6 text-amber-950"
        >
          <h2 id="pricing-status" className="font-bold">
            正式提供前のお知らせ
          </h2>
          <p className="mt-2">{plan.notice ?? "Proは月額の自動更新です。"}</p>
          <p className="mt-1">
            有料での提供を始める前に、サイト上で事前にお知らせします。
          </p>
          {actor && (
            <p className="mt-3 font-bold" data-testid="pricing-current-plan">
              あなたの現在のプラン: {plan.planLabel}。{plan.summary}
            </p>
          )}
        </section>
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
                `各ベンダーの入門資格（${FREE_PLAN_CERTIFICATION_LABEL}）の演習・模試、復習、履歴、学習分析をご利用いただけます。正式提供前の現在は、すべての機能を無料でお使いいただけます。`,
              ],
              [
                "Proは自動更新ですか？",
                "正式提供後は月額の自動更新になる予定です。現在はテスト環境のため請求は発生しません。",
              ],
              [
                "解約や返金はできますか？",
                "正式提供開始前に利用規約と特商法表記で条件をご案内します。",
              ],
              [
                "公式サービスですか？",
                "いいえ。Salesforce、AWS、Azure、Google Cloud、OutSystemsなど各資格の提供元とは無関係の非公式学習サービスです。",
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
