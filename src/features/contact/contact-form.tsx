"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { trackEvent } from "@/lib/analytics";

const categories = [
  ["SERVICE_USAGE", "サービスの使い方"],
  ["CONTENT_FEEDBACK", "問題内容・解説への指摘"],
  ["BILLING", "決済・契約"],
  ["BUG", "不具合"],
  ["CORPORATE_TRAINING", "法人利用・研修"],
  ["OTHER", "その他"],
] as const;

export function ContactForm({
  defaults,
}: {
  defaults?: { name?: string; email?: string };
}) {
  const [pending, setPending] = useState(false);
  const [reference, setReference] = useState("");
  const [error, setError] = useState("");

  async function submit(formData: FormData) {
    if (pending || reference) return;
    setPending(true);
    setError("");
    const response = await fetch("/api/contact-inquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: formData.get("name"),
        email: formData.get("email"),
        category: formData.get("category"),
        subject: formData.get("subject"),
        body: formData.get("body"),
        agreed: formData.get("agreed") === "on",
        website: formData.get("website"),
      }),
    });
    const result = (await response.json().catch(() => ({}))) as {
      referenceNumber?: string;
    };
    setPending(false);
    if (!response.ok || !result.referenceNumber) {
      setError(
        response.status === 429
          ? "送信回数が上限に達しました。しばらくしてからお試しください。"
          : "送信できませんでした。入力内容を確認して再度お試しください。",
      );
      return;
    }
    trackEvent("contact_submit", { source_page: "/contact" });
    setReference(result.referenceNumber);
  }

  if (reference)
    return (
      <div
        className="rounded-2xl border border-green-200 bg-green-50 p-6"
        role="status"
      >
        <h2 className="text-xl font-bold text-green-900">
          お問い合わせを受け付けました
        </h2>
        <p className="mt-2">
          受付番号：<strong>{reference}</strong>
        </p>
        <p className="mt-2 text-sm text-green-900">
          返信は外部メール送信ではなく、現在は管理画面での対応準備を優先しています。
        </p>
      </div>
    );

  return (
    <form
      action={submit}
      className="space-y-4 rounded-3xl border bg-white p-5 shadow-sm sm:p-8"
      data-clarity-mask="true"
    >
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="website">Web site</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <label className="block font-semibold">
        お名前
        <input
          className="mt-1 min-h-11 w-full rounded-lg border px-3"
          name="name"
          defaultValue={defaults?.name}
          maxLength={100}
          required
        />
      </label>
      <label className="block font-semibold">
        メールアドレス
        <input
          className="mt-1 min-h-11 w-full rounded-lg border px-3"
          name="email"
          defaultValue={defaults?.email}
          type="email"
          maxLength={254}
          required
        />
      </label>
      <label className="block font-semibold">
        問い合わせ種別
        <select
          className="mt-1 min-h-11 w-full rounded-lg border px-3"
          name="category"
        >
          {categories.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label className="block font-semibold">
        件名
        <input
          className="mt-1 min-h-11 w-full rounded-lg border px-3"
          name="subject"
          maxLength={200}
          required
        />
      </label>
      <label className="block font-semibold">
        本文
        <textarea
          className="mt-1 min-h-40 w-full rounded-lg border p-3"
          name="body"
          maxLength={5000}
          required
        />
      </label>
      <label className="flex items-start gap-3 text-sm">
        <input className="mt-1 size-5" name="agreed" type="checkbox" required />
        <span>
          <Link className="text-blue-700 underline" href="/terms">
            利用規約
          </Link>
          と
          <Link className="text-blue-700 underline" href="/privacy">
            プライバシーポリシー
          </Link>
          に同意します。
        </span>
      </label>
      {error && (
        <p
          className="rounded-lg bg-red-50 p-3 text-sm text-red-800"
          role="alert"
        >
          {error}
        </p>
      )}
      <Button
        className="min-h-11 w-full sm:w-auto"
        disabled={pending}
        type="submit"
      >
        {pending ? "送信中…" : "問い合わせを送信"}
      </Button>
    </form>
  );
}
