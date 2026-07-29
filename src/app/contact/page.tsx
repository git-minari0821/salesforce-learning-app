import type { Metadata } from "next";
import { ContactForm } from "@/features/contact/contact-form";
import { getActiveActor } from "@/lib/permissions";

export const metadata: Metadata = { title: "お問い合わせ" };

export default async function ContactPage() {
  const actor = await getActiveActor();
  return (
    <main className="flex-1 bg-slate-50 px-4 py-12">
      <section className="mx-auto max-w-2xl">
        <p className="font-bold text-blue-700">Contact</p>
        <h1 className="mt-2 text-3xl font-black">お問い合わせ</h1>
        <p className="mt-3 text-slate-600">
          サービスの使い方、不具合、問題内容、法人利用などをお知らせください。添付ファイルには対応していません。
        </p>
        <div className="mt-8">
          <ContactForm
            defaults={{ name: actor?.name ?? "", email: actor?.email ?? "" }}
          />
        </div>
      </section>
    </main>
  );
}
