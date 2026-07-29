import Link from "next/link";
import { EmptyState } from "@/components/ui/empty-state";
import { requireActiveUser } from "@/lib/permissions";
import { listOwnInquiries } from "@/services/contact-inquiry-service";

export default async function AccountInquiriesPage() {
  const user = await requireActiveUser();
  const items = await listOwnInquiries(user.id);
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">お問い合わせ履歴</h1>
        <Link
          className="min-h-11 rounded-lg bg-blue-700 px-4 py-2.5 font-semibold text-white"
          href="/contact"
        >
          新規問い合わせ
        </Link>
      </div>
      {items.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="お問い合わせはありません"
            description="送信したお問い合わせをここで確認できます。"
          />
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {items.map((item) => (
            <Link
              key={item.id}
              href={`/account/inquiries/${item.id}`}
              className="block rounded-xl border bg-white p-4 hover:border-blue-400"
            >
              <div className="flex flex-wrap justify-between gap-2">
                <strong>{item.subject}</strong>
                <span className="text-sm">{item.status}</span>
              </div>
              <p className="mt-1 text-sm text-slate-600">
                {item.referenceNumber} ·{" "}
                {item.updatedAt.toLocaleDateString("ja-JP")}
              </p>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
