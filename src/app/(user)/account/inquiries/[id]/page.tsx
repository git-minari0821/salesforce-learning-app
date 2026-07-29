import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { requireActiveUser } from "@/lib/permissions";
import {
  getOwnInquiry,
  ContactInquiryError,
} from "@/services/contact-inquiry-service";
import { addInquiryMessageAction } from "../actions";

export default async function InquiryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireActiveUser();
  const { id } = await params;
  let inquiry;
  try {
    inquiry = await getOwnInquiry(user.id, id);
  } catch (error) {
    if (error instanceof ContactInquiryError) notFound();
    throw error;
  }
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold">{inquiry.subject}</h1>
      <p className="mt-2 text-sm text-slate-600">
        {inquiry.referenceNumber} · {inquiry.status}
      </p>
      <section className="mt-6 rounded-xl border bg-white p-5">
        <h2 className="font-semibold">送信内容</h2>
        <p className="mt-3 break-words whitespace-pre-wrap">{inquiry.body}</p>
      </section>
      <section className="mt-5 space-y-3">
        <h2 className="font-semibold">メッセージ</h2>
        {inquiry.messages.map((message) => (
          <article key={message.id} className="rounded-xl border bg-white p-4">
            <p className="text-xs font-semibold text-slate-500">
              {message.senderType}
            </p>
            <p className="mt-2 break-words whitespace-pre-wrap">
              {message.body}
            </p>
          </article>
        ))}
      </section>
      {!["CLOSED", "SPAM"].includes(inquiry.status) && (
        <form
          action={addInquiryMessageAction}
          className="mt-6 rounded-xl border bg-white p-4"
        >
          <input type="hidden" name="inquiryId" value={inquiry.id} />
          <label className="font-semibold">
            追加メッセージ
            <textarea
              className="mt-2 min-h-32 w-full rounded-lg border p-3"
              name="body"
              maxLength={5000}
              required
            />
          </label>
          <Button className="mt-3 min-h-11" type="submit">
            追加する
          </Button>
        </form>
      )}
    </main>
  );
}
