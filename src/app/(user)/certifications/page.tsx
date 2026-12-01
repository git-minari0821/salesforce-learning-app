import type { Metadata } from "next";
import { CertificationIndex } from "@/features/certifications/certification-index";
import { auth } from "@/auth";
import { listCertificationPortal } from "@/repositories/certification-repository";
import { Breadcrumb } from "@/components/marketing/breadcrumb";
import { SUPPORTED_VENDORS_TEXT } from "@/lib/brand";
import { createPublicMetadata } from "@/lib/seo";

export const metadata: Metadata = createPublicMetadata({
  title: "IT資格一覧・試験対策",
  description: `対応中の${SUPPORTED_VENDORS_TEXT}のIT資格を、ベンダー・カテゴリ別の一覧で問題数や公開状況とあわせて確認できます。`,
  path: "/certifications",
});

export default async function CertificationsPage({
  searchParams,
}: {
  searchParams: Promise<{ vendor?: string | string[] }>;
}) {
  const [session, params] = await Promise.all([auth(), searchParams]);
  const certifications = await listCertificationPortal(session?.user?.id);
  return (
    <main className="mx-auto w-full max-w-[92rem] min-w-0 flex-1 overflow-x-hidden px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumb
        items={[
          { name: "ホーム", path: "/" },
          { name: "資格一覧", path: "/certifications" },
        ]}
      />
      <div className="mb-6 max-w-3xl">
        <p className="text-sm font-bold tracking-wide text-blue-700">
          CERTIFICATION PORTAL
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
          次のキャリアにつながる資格を探す
        </h1>
        <p className="mt-4 text-base leading-7 text-slate-600">
          ベンダー・カテゴリ別の資格一覧です。資格名を選ぶと、試験情報と演習・復習・模試の入口がある詳細ページへ進みます。
        </p>
      </div>
      <CertificationIndex
        // 一覧に必要な項目だけをクライアントへ渡す（説明・難易度などは詳細ページ）
        items={certifications.map((item) => ({
          id: item.id,
          name: item.name,
          japaneseName: item.japaneseName,
          slug: item.slug,
          category: item.category,
          vendorSlug: item.vendorSlug,
          vendorName: item.vendorName,
          vendorSortOrder: item.vendorSortOrder,
          isPublished: item.isPublished,
          publishedQuestionCount: item.publishedQuestionCount,
          answeredQuestionCount: item.answeredQuestionCount,
        }))}
        isAuthenticated={Boolean(session?.user?.id)}
        initialVendor={
          typeof params.vendor === "string" ? params.vendor : undefined
        }
      />
    </main>
  );
}
