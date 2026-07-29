import Link from "next/link";
import { Button } from "@/components/ui/button";
import { requireEditorOrAdmin } from "@/lib/permissions";
import { getAdminDashboard } from "@/services/admin-service";
import { getAnalyticsConfig, isAnalyticsConfigured } from "@/lib/analytics";
import { absoluteUrl } from "@/lib/seo";
export default async function AdminPage() {
  const user = await requireEditorOrAdmin();
  const stats = await getAdminDashboard({ id: user.id, role: user.role });
  const analytics = getAnalyticsConfig();
  const cards = [
    ["公開問題", stats.published],
    ["下書き", stats.draft],
    ["レビュー待ち", stats.review],
    ["要更新", stats.stale],
  ];
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 overflow-x-hidden px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold sm:text-3xl">管理ダッシュボード</h1>
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map(([label, count]) => (
          <div key={String(label)} className="rounded-xl border bg-white p-4">
            <p className="text-sm text-gray-600">{label}</p>
            <p className="mt-2 text-3xl font-bold">{count}</p>
          </div>
        ))}
      </div>
      {user.role === "ADMIN" && (
        <section className="mt-6 rounded-xl border bg-white p-4 sm:p-5">
          <h2 className="font-semibold">Analytics・SEO設定状況</h2>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
            {[
              [
                "GA4",
                analytics.gaMeasurementId ? "Configured" : "Not configured",
              ],
              [
                "Microsoft Clarity",
                analytics.clarityProjectId ? "Configured" : "Not configured",
              ],
              [
                "Production analytics",
                analytics.enabled &&
                analytics.environment === "production" &&
                isAnalyticsConfigured()
                  ? "Production only"
                  : "Disabled in this environment",
              ],
              ["Cookie consent", "Configured"],
              [
                "Search Console",
                analytics.searchConsoleConfigured
                  ? "Configured"
                  : "Not configured",
              ],
              ["OGP / manifest", "Configured"],
              [
                "Index environment",
                process.env.VERCEL_ENV === "production"
                  ? "Production only"
                  : "Disabled in this environment",
              ],
            ].map(([label, value]) => (
              <div className="rounded-lg bg-slate-50 p-3" key={label}>
                <dt className="text-slate-500">{label}</dt>
                <dd className="mt-1 font-semibold text-slate-900">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
            <a
              className="text-blue-700 hover:underline"
              href={absoluteUrl("/sitemap.xml")}
            >
              sitemap.xml
            </a>
            <a
              className="text-blue-700 hover:underline"
              href={absoluteUrl("/robots.txt")}
            >
              robots.txt
            </a>
            <span className="text-slate-500">IDや検証値は表示しません</span>
          </div>
        </section>
      )}
      {user.role === "ADMIN" && (
        <section className="mt-6 rounded-xl border bg-white p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-semibold">運用サマリー</h2>
            <Link
              className="text-sm font-semibold text-blue-700"
              href="/admin/inquiries"
            >
              問い合わせ管理へ
            </Link>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <p>
              新規問い合わせ
              <strong className="block text-lg">
                {stats.operations?.newInquiries ?? 0}
              </strong>
            </p>
            <p>
              未対応
              <strong className="block text-lg">
                {stats.operations?.openInquiries ?? 0}
              </strong>
            </p>
            <p>
              問題フィードバック
              <strong className="block text-lg">
                {stats.operations?.feedbacks ?? 0}
              </strong>
            </p>
            <p>
              7日間の新規ユーザー
              <strong className="block text-lg">
                {stats.operations?.newUsers ?? 0}
              </strong>
            </p>
            <p>
              7日間の学習セッション
              <strong className="block text-lg">
                {stats.operations?.sessions ?? 0}
              </strong>
            </p>
            <p>
              Sandbox契約
              <strong className="block text-lg">
                {stats.operations?.sandboxSubscriptions ?? 0}
              </strong>
            </p>
            <p>
              Webhook失敗
              <strong className="block text-lg">
                {stats.operations?.webhookFailures ?? 0}
              </strong>
            </p>
          </div>
        </section>
      )}
      {user.role === "ADMIN" && (
        <section className="mt-6 rounded-xl border bg-white p-4 sm:p-5">
          <h2 className="font-semibold">AI補助解説の利用量</h2>
          <div className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
            <p>
              質問回数{" "}
              <strong className="block text-lg">
                {stats.aiTutorUsage._count.id}
              </strong>
            </p>
            <p>
              入力トークン{" "}
              <strong className="block text-lg">
                {stats.aiTutorUsage._sum.inputTokens ?? 0}
              </strong>
            </p>
            <p>
              出力トークン{" "}
              <strong className="block text-lg">
                {stats.aiTutorUsage._sum.outputTokens ?? 0}
              </strong>
            </p>
            <p>
              合計トークン{" "}
              <strong className="block text-lg">
                {stats.aiTutorUsage._sum.totalTokens ?? 0}
              </strong>
            </p>
            <p>
              キャッシュ入力{" "}
              <strong className="block text-lg">
                {stats.aiTutorUsage._sum.cachedInputTokens ?? 0}
              </strong>
            </p>
            <p>
              Reasoning{" "}
              <strong className="block text-lg">
                {stats.aiTutorUsage._sum.reasoningTokens ?? 0}
              </strong>
            </p>
          </div>
        </section>
      )}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        {user.role === "ADMIN" && (
          <Button
            className="h-11"
            variant="outline"
            render={<Link href="/admin/subscriptions" />}
          >
            Stripe契約確認
          </Button>
        )}
        {user.role === "ADMIN" && (
          <Button
            className="h-11"
            variant="outline"
            render={<Link href="/admin/questions/phase20" />}
          >
            Phase20生成進捗
          </Button>
        )}
        {user.role === "ADMIN" && (
          <Button
            className="h-11"
            variant="outline"
            render={<Link href="/admin/questions/phase23" />}
          >
            Phase23生成進捗
          </Button>
        )}
        {user.role === "ADMIN" && (
          <Button
            className="h-11"
            variant="outline"
            render={<Link href="/admin/questions/csv" />}
          >
            CSVインポート・エクスポート
          </Button>
        )}
        {user.role === "ADMIN" && (
          <Button
            className="h-11"
            variant="secondary"
            render={<Link href="/admin/questions/ai-generate" />}
          >
            AIで問題案を生成
          </Button>
        )}
        <Button className="h-11" render={<Link href="/admin/questions/new" />}>
          問題を登録
        </Button>
        <Button
          className="h-11"
          variant="outline"
          render={<Link href="/admin/questions" />}
        >
          問題一覧
        </Button>
        {user.role === "ADMIN" && (
          <Button
            className="h-11"
            variant="outline"
            render={<Link href="/admin/users" />}
          >
            ユーザー管理
          </Button>
        )}
        <Button
          className="h-11"
          variant="outline"
          render={<Link href="/admin/certifications" />}
        >
          資格管理
        </Button>
        <Button
          className="h-11"
          variant="outline"
          render={<Link href="/admin/categories" />}
        >
          カテゴリ管理
        </Button>
      </div>
      <section className="mt-8">
        <h2 className="text-lg font-semibold">最近更新された問題</h2>
        <div className="mt-3 space-y-2">
          {stats.recent.map((item) => (
            <Link
              key={item.id}
              href={`/admin/questions/${item.id}/edit`}
              className="block min-w-0 rounded-lg border p-4 hover:bg-gray-50"
            >
              <span className="mr-2 text-xs text-gray-600">{item.status}</span>
              <span className="text-sm break-words">{item.questionText}</span>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
