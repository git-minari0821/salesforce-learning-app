import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/permissions";
import { updateInquiryAction } from "../actions";

export default async function AdminInquiryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const [inquiry, admins] = await Promise.all([
    db.contactInquiry.findUnique({
      where: { id },
      include: {
        messages: { orderBy: { createdAt: "asc" } },
        auditLogs: { orderBy: { createdAt: "desc" } },
      },
    }),
    db.user.findMany({
      where: { role: "ADMIN", isActive: true },
      select: { id: true, name: true },
    }),
  ]);
  if (!inquiry) notFound();
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold">{inquiry.subject}</h1>
      <p className="mt-2 text-sm">
        {inquiry.referenceNumber} · {inquiry.email}
      </p>
      <section className="mt-5 rounded-xl border bg-white p-5">
        <h2 className="font-semibold">本文</h2>
        <p className="mt-3 break-words whitespace-pre-wrap">{inquiry.body}</p>
      </section>
      <form
        action={updateInquiryAction}
        className="mt-5 grid gap-4 rounded-xl border bg-white p-5 sm:grid-cols-2"
      >
        <input type="hidden" name="inquiryId" value={inquiry.id} />
        <label>
          ステータス
          <select
            className="mt-1 min-h-11 w-full rounded-lg border px-3"
            name="status"
            defaultValue={inquiry.status}
          >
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
        </label>
        <label>
          優先度
          <select
            className="mt-1 min-h-11 w-full rounded-lg border px-3"
            name="priority"
            defaultValue={inquiry.priority}
          >
            {["LOW", "NORMAL", "HIGH", "URGENT"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label>
          担当者
          <select
            className="mt-1 min-h-11 w-full rounded-lg border px-3"
            name="assignedAdminId"
            defaultValue={inquiry.assignedAdminId ?? ""}
          >
            <option value="">未割当</option>
            {admins.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name ?? "管理者"}
              </option>
            ))}
          </select>
        </label>
        <label className="sm:col-span-2">
          返信文ドラフト・内部対応メモ
          <textarea
            className="mt-1 min-h-32 w-full rounded-lg border p-3"
            name="note"
            maxLength={2000}
          />
        </label>
        <Button className="min-h-11 sm:w-fit">更新・履歴保存</Button>
      </form>
      <section className="mt-6 space-y-3">
        <h2 className="font-semibold">対応履歴</h2>
        {inquiry.messages.map((m) => (
          <article key={m.id} className="rounded-xl border bg-white p-4">
            <p className="text-xs text-slate-500">
              {m.senderType} · {m.createdAt.toLocaleString("ja-JP")}
            </p>
            <p className="mt-2 break-words whitespace-pre-wrap">{m.body}</p>
          </article>
        ))}
      </section>
    </main>
  );
}
