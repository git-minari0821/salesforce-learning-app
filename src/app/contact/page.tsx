import type { Metadata } from "next";
export const metadata: Metadata = { title: "お問い合わせ" };
export default function ContactPage() {
  return (
    <main className="flex flex-1 items-center bg-slate-50 px-4 py-16">
      <section className="mx-auto max-w-xl rounded-3xl border bg-white p-8 shadow-sm">
        <p className="font-bold text-blue-700">Contact</p>
        <h1 className="mt-2 text-3xl font-black">お問い合わせ</h1>
        <p className="mt-5 leading-7 text-slate-600">
          お問い合わせフォームは準備中です。正式提供前に連絡先メールアドレスまたは安全なフォームを設置します。
        </p>
        <div className="mt-6 rounded-xl bg-blue-50 p-4 text-sm font-bold text-blue-900">
          お問い合わせ機能は準備中
        </div>
      </section>
    </main>
  );
}
