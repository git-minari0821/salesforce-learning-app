import type { Metadata } from "next";
import { ContactForm } from "@/features/contact/contact-form";
import { getActiveActor } from "@/lib/permissions";
import { createPublicMetadata } from "@/lib/seo";
import { Breadcrumb } from "@/components/marketing/breadcrumb";

export const metadata: Metadata = createPublicMetadata({
  title: "お問い合わせ",
  description:
    "Salesforce Learning Platformへのご質問、問題報告、β版、料金に関するお問い合わせを受け付けます。",
  path: "/contact",
});

export default async function ContactPage() {
  const actor = await getActiveActor();
  return (
    <main className="flex-1 bg-slate-50 px-4 py-12">
      <section className="mx-auto max-w-2xl">
        <Breadcrumb
          items={[
            { name: "ホーム", path: "/" },
            { name: "お問い合わせ", path: "/contact" },
          ]}
        />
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
