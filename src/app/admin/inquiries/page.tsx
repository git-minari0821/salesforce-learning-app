import Link from "next/link";
import { requireAdmin } from "@/lib/permissions";
import { maskEmail } from "@/schemas/contact-inquiry";
import { listAdminInquiries } from "@/services/contact-inquiry-service";

export default async function AdminInquiriesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  await requireAdmin();
  const query = await searchParams;
  const items = await listAdminInquiries({
    status: query.status as never,
    category: query.category,
    q: query.q,
  });
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold">問い合わせ管理</h1>
      <form className="mt-5 grid gap-3 rounded-xl border bg-white p-4 sm:grid-cols-4">
        <input
          className="min-h-11 rounded-lg border px-3"
          name="q"
          placeholder="受付番号・件名"
          defaultValue={query.q}
        />
        <select
          className="min-h-11 rounded-lg border px-3"
          name="status"
          defaultValue={query.status}
        >
          <option value="">全ステータス</option>
          {[
            "NEW",
            "IN_PROGRESS",
            "WAITING_FOR_USER",
            "RESOLVED",
            "CLOSED",
            "SPAM",
          ].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
        <select
          className="min-h-11 rounded-lg border px-3"
          name="category"
          defaultValue={query.category}
        >
          <option value="">全種別</option>
          {[
            "SERVICE_USAGE",
            "CONTENT_FEEDBACK",
            "BILLING",
            "BUG",
            "CORPORATE_TRAINING",
            "OTHER",
          ].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
        <button className="min-h-11 rounded-lg bg-blue-700 px-4 font-semibold text-white">
          検索
        </button>
      </form>
      <div className="mt-5 space-y-3">
        {items.map((item) => (
          <Link
            key={item.id}
            href={`/admin/inquiries/${item.id}`}
            className="block rounded-xl border bg-white p-4 hover:border-blue-400"
          >
            <div className="flex flex-wrap justify-between gap-2">
              <strong>{item.subject}</strong>
              <span>
                {item.status} / {item.priority}
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-600">
              {item.referenceNumber} · {maskEmail(item.email)} · {item.category}{" "}
              · {item.updatedAt.toLocaleString("ja-JP")}
            </p>
          </Link>
        ))}
      </div>
    </main>
  );
}
