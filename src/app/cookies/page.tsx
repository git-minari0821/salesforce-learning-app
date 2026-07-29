import type { Metadata } from "next";
import { Breadcrumb } from "@/components/marketing/breadcrumb";
import { CookieSettingsButton } from "@/components/analytics/cookie-settings-button";
import { createPublicMetadata } from "@/lib/seo";

export const metadata: Metadata = createPublicMetadata({
  title: "Cookieポリシー",
  description:
    "Salesforce Learning Platformにおける必須Cookie、アクセス解析、同意設定について説明します。",
  path: "/cookies",
});

export default function CookiesPage() {
  return (
    <main className="flex-1 bg-slate-50 px-4 py-12 sm:py-16">
      <article className="mx-auto max-w-3xl rounded-3xl border bg-white p-6 shadow-sm sm:p-10">
        <Breadcrumb
          items={[
            { name: "ホーム", path: "/" },
            { name: "Cookieポリシー", path: "/cookies" },
          ]}
        />
        <h1 className="mt-6 text-3xl font-black">Cookieポリシー</h1>
        <p className="mt-4 leading-7 text-slate-600">
          本サービスが利用するブラウザ保存情報と、利用者が選択できるアクセス解析設定について説明します。
        </p>
        <div className="mt-8 space-y-8">
          <section>
            <h2 className="text-lg font-bold">必須Cookie</h2>
            <p className="mt-2 text-sm leading-7 text-slate-600">
              ログイン状態の維持、セキュリティ、画面の基本動作に必要です。拒否した場合も、必須Cookieはサービス提供のため利用されます。
            </p>
          </section>
          <section>
            <h2 className="text-lg font-bold">Analytics Cookie</h2>
            <p className="mt-2 text-sm leading-7 text-slate-600">
              同意された場合のみ、Google Analytics 4およびMicrosoft
              Clarityを利用できる構成です。現在、計測IDが未設定の場合はスクリプトを読み込まず、データを送信しません。
            </p>
          </section>
          <section>
            <h2 className="text-lg font-bold">保存する同意情報</h2>
            <p className="mt-2 text-sm leading-7 text-slate-600">
              選択内容、同意仕様のバージョン、選択日時をブラウザのlocalStorageへ保存します。個人を識別する情報は含めません。
            </p>
          </section>
          <section>
            <h2 className="text-lg font-bold">設定変更</h2>
            <p className="mt-2 text-sm leading-7 text-slate-600">
              以下のボタンまたは全ページのフッターから、いつでも設定を変更できます。
            </p>
            <div className="mt-3">
              <CookieSettingsButton />
            </div>
          </section>
        </div>
      </article>
    </main>
  );
}
