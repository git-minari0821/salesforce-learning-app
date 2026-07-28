import { requireAdmin } from "@/lib/permissions";
import { db } from "@/lib/db";

const mask = (value: string) =>
  value.length < 12 ? "••••" : `${value.slice(0, 6)}…${value.slice(-4)}`;
const date = (value: Date | null) =>
  value
    ? new Intl.DateTimeFormat("ja-JP", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(value)
    : "—";

export default async function AdminSubscriptionsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const [subscriptions, events] = await Promise.all([
    db.billingSubscription.findMany({
      where: {
        ...(params.status ? { status: params.status as never } : {}),
        ...(params.q
          ? {
              user: {
                OR: [
                  { name: { contains: params.q, mode: "insensitive" } },
                  { email: { contains: params.q, mode: "insensitive" } },
                ],
              },
            }
          : {}),
      },
      include: { user: { select: { name: true, email: true } } },
      orderBy: { updatedAt: "desc" },
      take: 50,
    }),
    db.stripeWebhookEvent.findMany({
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
      <p className="font-bold text-blue-700">Stripe sandbox</p>
      <h1 className="mt-2 text-3xl font-black">契約・Webhook確認</h1>
      <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        テスト環境専用です。管理画面から契約変更・返金・強制解約はできません。
      </p>
      <form className="mt-6 grid gap-3 sm:grid-cols-[1fr_220px_auto]">
        <input
          name="q"
          defaultValue={params.q}
          placeholder="名前・メール検索"
          className="min-h-11 rounded-lg border px-3"
        />
        <select
          name="status"
          defaultValue={params.status ?? ""}
          className="min-h-11 rounded-lg border px-3"
        >
          <option value="">全ステータス</option>
          {[
            "ACTIVE",
            "TRIALING",
            "PAST_DUE",
            "CANCELED",
            "INCOMPLETE",
            "UNPAID",
            "PAUSED",
          ].map((status) => (
            <option key={status}>{status}</option>
          ))}
        </select>
        <button className="min-h-11 rounded-lg bg-blue-700 px-5 font-bold text-white">
          絞り込む
        </button>
      </form>
      <div className="mt-6 overflow-hidden rounded-xl border">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-slate-50">
              <tr>
                {[
                  "ユーザー",
                  "Customer",
                  "Subscription",
                  "状態",
                  "Price",
                  "次回更新",
                  "解約予定",
                  "最終同期",
                ].map((label) => (
                  <th className="p-3" key={label}>
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {subscriptions.map((subscription) => (
                <tr key={subscription.id} className="border-t">
                  <td className="p-3">
                    {subscription.user.name ?? "—"}
                    <br />
                    <span className="text-xs text-slate-500">
                      {subscription.user.email}
                    </span>
                  </td>
                  <td className="p-3 font-mono">
                    {mask(subscription.stripeCustomerId)}
                  </td>
                  <td className="p-3 font-mono">
                    {mask(subscription.stripeSubscriptionId)}
                  </td>
                  <td className="p-3 font-bold">{subscription.status}</td>
                  <td className="p-3 font-mono">
                    {mask(subscription.stripePriceId)}
                  </td>
                  <td className="p-3">{date(subscription.currentPeriodEnd)}</td>
                  <td className="p-3">
                    {subscription.cancelAtPeriodEnd ? "あり" : "なし"}
                  </td>
                  <td className="p-3">{date(subscription.lastSyncedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!subscriptions.length && (
          <p className="p-8 text-center text-slate-500">
            契約データはありません。
          </p>
        )}
      </div>
      <section className="mt-8 rounded-xl border p-5">
        <h2 className="text-xl font-bold">Webhookイベント（直近20件）</h2>
        <ul className="mt-4 divide-y text-sm">
          {events.map((event) => (
            <li
              key={event.id}
              className="grid gap-1 py-3 sm:grid-cols-[1fr_160px_180px]"
            >
              <span>{event.eventType}</span>
              <strong>{event.processingStatus}</strong>
              <span>{date(event.createdAt)}</span>
            </li>
          ))}
        </ul>
        {!events.length && (
          <p className="mt-3 text-slate-500">Webhook履歴はありません。</p>
        )}
      </section>
    </main>
  );
}
