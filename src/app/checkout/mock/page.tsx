import type { Metadata } from "next";
import Link from "next/link";
import { LockKeyhole } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { privatePageMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...privatePageMetadata,
  title: "Proプランお申し込み（準備中）",
};
export default function CheckoutMockPage() {
  return (
    <main className="flex flex-1 items-center bg-slate-50 px-4 py-16">
      <section className="mx-auto w-full max-w-xl rounded-3xl border bg-white p-6 shadow-lg sm:p-10">
        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
          テスト準備中
        </span>
        <h1 className="mt-5 text-3xl font-black">Proプラン</h1>
        <div className="mt-6 rounded-2xl bg-blue-50 p-5">
          <p className="text-3xl font-black">月額 ¥980</p>
          <p className="mt-1 text-sm text-slate-600">
            毎月自動更新予定・全資格・全問題が利用可能
          </p>
        </div>
        <ul className="mt-6 space-y-3 text-sm leading-6">
          <li>解約・契約管理画面は正式提供時に利用可能になります。</li>
          <li>支払い情報はStripe Checkoutで安全に処理する予定です。</li>
          <li>現在はカード情報を入力できず、課金も発生しません。</li>
        </ul>
        <div className="mt-7 flex min-h-11 items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 font-bold text-amber-950">
          <LockKeyhole className="size-5" />
          Stripe決済は準備中です
        </div>
        <Link
          className={cn(
            buttonVariants({ variant: "outline", size: "lg" }),
            "mt-4 min-h-11 w-full",
          )}
          href="/pricing"
        >
          料金ページへ戻る
        </Link>
      </section>
    </main>
  );
}
