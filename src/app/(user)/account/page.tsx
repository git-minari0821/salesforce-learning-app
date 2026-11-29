import { BillingAction } from "@/features/billing/billing-action";
import { BILLING_ENFORCEMENT_ENABLED, planFeatures } from "@/lib/billing";
import { requireUser } from "@/lib/permissions";
import { getPlanStatusDisplay } from "@/lib/plan-status-display";
import { getStripeSandboxConfig } from "@/lib/stripe-config";
import { getSubscriptionStatus } from "@/services/stripe-billing-service";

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
  const configured = Boolean(getStripeSandboxConfig());
  const plan = getPlanStatusDisplay(subscription);
  // 課金制御が無効な間は、プランに関係なく全機能を使える。その事実と同じ一覧を出す。
  const features =
    BILLING_ENFORCEMENT_ENABLED && plan.planLabel === "Free"
      ? planFeatures.FREE
      : planFeatures.PRO;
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
      {plan.notice && (
        <p
          className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 font-semibold text-amber-900"
          data-testid="billing-notice"
        >
          {plan.notice}
        </p>
      )}
      <div className="mt-6 grid gap-5 md:grid-cols-2">
        <section
          className="rounded-2xl border p-6 shadow-sm"
          aria-labelledby="current-plan"
        >
          <p id="current-plan" className="text-sm text-slate-500">
            現在のプラン
          </p>
          <p className="mt-2 text-3xl font-black">{plan.planLabel}</p>
          <p className="mt-2 text-sm text-slate-700">{plan.summary}</p>
          {plan.rows.length > 0 && (
            <dl className="mt-4 space-y-2 text-sm">
              {plan.rows.map((row) => (
                <div key={row.label} className="flex justify-between gap-4">
                  <dt className="text-slate-600">{row.label}</dt>
                  <dd className="text-right font-bold">{row.value}</dd>
                </div>
              ))}
            </dl>
          )}
          {plan.guidance && (
            <p
              className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm font-semibold text-amber-950"
              role="status"
            >
              {plan.guidance}
            </p>
          )}
          <div className="mt-6">
            <BillingAction action={plan.action} configured={configured} />
          </div>
        </section>
        <section className="rounded-2xl border p-6 shadow-sm">
          <p className="text-sm text-slate-500">
            {BILLING_ENFORCEMENT_ENABLED
              ? "プランに含まれる機能"
              : "現在利用できる機能（正式提供前のため全機能）"}
          </p>
          <ul className="mt-3 space-y-2 text-sm leading-6">
            {features.map((feature) => (
              <li key={feature}>・{feature}</li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
