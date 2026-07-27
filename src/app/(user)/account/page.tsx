import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { getAiUsageSummary, getMockPlan } from "@/lib/billing";
import { requireUser } from "@/lib/permissions";
import { cn } from "@/lib/utils";

export default async function AccountPage() {
  const user = await requireUser();
  const plan = getMockPlan(user.role);
  const usage = getAiUsageSummary(plan, 0);
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6">
      <p className="font-bold text-blue-700">Account</p>
      <h1 className="mt-2 text-3xl font-black">アカウント・契約情報</h1>
      <div className="mt-8 grid gap-5 md:grid-cols-2">
        <section className="rounded-2xl border p-6 shadow-sm">
          <p className="text-sm text-slate-500">現在のプラン</p>
          <p className="mt-2 text-3xl font-black">{plan}</p>
          <p className="mt-3 text-sm text-slate-600">
            課金機能は準備中です。現在の利用権限は変更されません。
          </p>
          <Link
            className={cn(
              buttonVariants({ size: "lg" }),
              "mt-6 min-h-11 bg-blue-700",
            )}
            href="/pricing"
          >
            アップグレード
          </Link>
        </section>
        <section className="rounded-2xl border p-6 shadow-sm">
          <p className="text-sm text-slate-500">AI質問利用数（モック）</p>
          <p className="mt-2 text-3xl font-black">
            {usage.used} / {usage.limit}回
          </p>
          <div className="mt-4 h-2 rounded-full bg-slate-100">
            <div className="h-full w-0 rounded-full bg-blue-600" />
          </div>
          <p className="mt-3 text-sm text-slate-600">
            残り {usage.remaining}回・次回リセット日は正式提供時に表示します。
          </p>
        </section>
      </div>
      <section className="mt-5 rounded-2xl border p-6">
        <h2 className="font-bold">契約管理</h2>
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            className="min-h-11 rounded-lg border px-4 font-bold text-slate-500"
            disabled
          >
            契約管理（準備中）
          </button>
          <button
            className="min-h-11 rounded-lg border px-4 font-bold text-slate-500"
            disabled
          >
            請求履歴（準備中）
          </button>
        </div>
      </section>
    </main>
  );
}
