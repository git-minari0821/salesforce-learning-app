import type { Metadata } from "next";
import Link from "next/link";
import { ShieldX } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { privatePageMetadata } from "@/lib/seo";

export const metadata: Metadata = privatePageMetadata;

export default function ForbiddenPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <section className="max-w-md text-center">
        <ShieldX
          className="mx-auto size-12 text-amber-600"
          aria-hidden="true"
        />
        <p className="mt-3 font-medium text-amber-700">403</p>
        <h1 className="mt-1 text-2xl font-semibold">
          アクセス権限がありません
        </h1>
        <p className="mt-3 text-gray-600">
          このページを表示する権限がありません。管理者権限が必要な場合は担当者へお問い合わせください。
        </p>
        <Link
          href="/dashboard"
          className={buttonVariants({ className: "mt-6 min-h-11" })}
        >
          ダッシュボードへ戻る
        </Link>
      </section>
    </main>
  );
}
