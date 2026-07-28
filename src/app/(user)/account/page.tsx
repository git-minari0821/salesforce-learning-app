import { BillingAction } from "@/features/billing/billing-action";
import { getAiUsageSummary } from "@/lib/billing";
import { getSubscriptionPeriodDisplay } from "@/lib/billing-subscription-display";
import { requireUser } from "@/lib/permissions";
import { getStripeSandboxConfig } from "@/lib/stripe-config";
import {
  getSubscriptionStatus,
  hasActiveProStatus,
} from "@/services/stripe-billing-service";

const formatDate = (value: Date | null | undefined) =>
  value
    ? new Intl.DateTimeFormat("ja-JP", { dateStyle: "medium" }).format(value)
    : "—";

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string }>;
}) {
  const user = await requireUser();
  const [subscription, params] = await Promise.all([
    getSubscriptionStatus(user.id),
    searchParams,
  ]);
  const pro = hasActiveProStatus(subscription?.status);
  const usage = getAiUsageSummary(pro ? "PRO" : "FREE", 0);
  const configured = Boolean(getStripeSandboxConfig());
  const periodDisplay = getSubscriptionPeriodDisplay(
    subscription?.cancelAtPeriodEnd ?? false,
  );
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6">
      <p className="font-bold text-blue-700">Account</p>
      <h1 className="mt-2 text-3xl font-black">アカウント・契約情報</h1>
      {params.checkout === "success" && (
        <div className="mt-6 rounded-xl border border-blue-200 bg-blue-50 p-4">
          <p className="font-bold text-blue-950">決済処理を確認しています</p>
          <p className="mt-1 text-sm text-blue-800">
            契約確定はWebhook反映後に表示されます。未反映の場合は数秒後に再読み込みしてください。
          </p>
        </div>
      )}
      <p className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-900">
        Stripeサンドボックス（テスト環境）です。実際の請求は発生しません。課金状態による機能制限も無効です。
      </p>
      <div className="mt-6 grid gap-5 md:grid-cols-2">
        <section className="rounded-2xl border p-6 shadow-sm">
          <p className="text-sm text-slate-500">現在のプラン</p>
          <p className="mt-2 text-3xl font-black">{pro ? "PRO" : "FREE"}</p>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt>契約状態</dt>
              <dd className="flex flex-wrap items-center justify-end gap-2 font-bold">
                <span>{subscription?.status ?? "NONE"}</span>
                {periodDisplay.badge && (
                  <span className="rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-xs text-amber-900">
                    {periodDisplay.badge}
                  </span>
                )}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt>月額料金</dt>
              <dd>¥980（テスト）</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt>{periodDisplay.dateLabel}</dt>
              <dd className="text-right">
                {formatDate(subscription?.currentPeriodEnd)}
                {periodDisplay.dateSuffix}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt>Stripe Customer</dt>
              <dd>{subscription ? "作成済み" : "未作成"}</dd>
            </div>
          </dl>
          {periodDisplay.guidance && (
            <p
              className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm font-semibold text-amber-950"
              role="status"
            >
              {periodDisplay.guidance}
            </p>
          )}
          <div className="mt-6">
            <BillingAction
              action={subscription ? "PORTAL" : "CHECKOUT"}
              configured={configured}
            />
          </div>
        </section>
        <section className="rounded-2xl border p-6 shadow-sm">
          <p className="text-sm text-slate-500">AI質問利用数</p>
          <p className="mt-2 text-3xl font-black">
            {usage.used} / {usage.limit}回
          </p>
          <div className="mt-4 h-2 rounded-full bg-slate-100">
            <div className="h-full w-0 rounded-full bg-blue-600" />
          </div>
          <p className="mt-3 text-sm text-slate-600">
            残り {usage.remaining}回。課金制御は現在無効です。
          </p>
        </section>
      </div>
    </main>
  );
}
