import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { getActiveActor } from "@/lib/permissions";
import { applyBetaAction } from "./actions";
import { APP_NAME, createPublicMetadata } from "@/lib/seo";
import { TrackOnMount } from "@/components/analytics/track-on-mount";
import { Breadcrumb } from "@/components/marketing/breadcrumb";

export const metadata: Metadata = createPublicMetadata({
  title: "無料β版のご案内",
  description: `${APP_NAME}の正式公開前β版へ参加し、学習体験の改善にご協力いただけます。`,
  path: "/beta",
});

export default async function BetaPage({
  searchParams,
}: {
  searchParams: Promise<{ applied?: string }>;
}) {
  const [actor, query] = await Promise.all([getActiveActor(), searchParams]);
  return (
    <main className="flex-1 bg-slate-50 px-4 py-12">
      {query.applied === "1" ? <TrackOnMount event="beta_apply" /> : null}
      <section className="mx-auto max-w-3xl">
        <Breadcrumb
          items={[
            { name: "ホーム", path: "/" },
            { name: "無料β版", path: "/beta" },
          ]}
        />
        <p className="font-bold text-blue-700">Free beta</p>
        <h1 className="mt-2 text-3xl font-black">無料β版ユーザー募集</h1>
        <p className="mt-4 leading-7 text-slate-700">
          正式販売前の品質改善に協力いただける利用者を募集しています。β期間中の課金はなく、本サービスはSalesforce、AWS、Azure、Google
          Cloud、OutSystemsなど各資格の提供元の公式サービスではありません。試験合格を保証するものではありません。
        </p>
        <div className="mt-6 rounded-2xl border bg-white p-6">
          <h2 className="text-xl font-bold">対象</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5">
            <li>
              Salesforce・AWS・Azure・Google
              Cloud・OutSystemsなどのIT資格を学習中または予定している方
            </li>
            <li>使いやすさや内容についてフィードバックできる方</li>
            <li>β版の変更・停止可能性を理解いただける方</li>
          </ul>
        </div>
        {query.applied === "1" ? (
          <div className="mt-6 rounded-xl bg-green-50 p-5 font-semibold text-green-900">
            β版への申込を記録しました。
          </div>
        ) : actor ? (
          <form
            action={applyBetaAction}
            className="mt-6 space-y-4 rounded-2xl border bg-white p-6"
            data-clarity-mask="true"
          >
            <label className="block font-semibold">
              利用目的
              <textarea
                className="mt-2 min-h-28 w-full rounded-lg border p-3"
                name="purpose"
                maxLength={1000}
                required
              />
            </label>
            <label className="block font-semibold">
              学習予定資格
              <input
                className="mt-2 min-h-11 w-full rounded-lg border px-3"
                name="plannedCertification"
                maxLength={200}
                required
              />
            </label>
            <label className="flex gap-3">
              <input
                className="size-5"
                type="checkbox"
                name="canProvideFeedback"
              />
              <span>フィードバックへの協力が可能です</span>
            </label>
            <Button className="min-h-11">無料β版へ申し込む</Button>
          </form>
        ) : (
          <Link
            className="mt-6 inline-flex min-h-11 items-center rounded-lg bg-blue-700 px-5 font-semibold text-white"
            href="/login?callbackUrl=/beta"
          >
            ログインして申し込む
          </Link>
        )}
      </section>
    </main>
  );
}
