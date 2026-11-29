import type { Metadata } from "next";
import { CertificationPortal } from "@/features/certifications/certification-portal";
import { auth } from "@/auth";
import { listCertificationPortal } from "@/repositories/certification-repository";
import { Breadcrumb } from "@/components/marketing/breadcrumb";
import { createPublicMetadata } from "@/lib/seo";

export const metadata: Metadata = createPublicMetadata({
  title: "Salesforce資格一覧・試験対策",
  description:
    "対応中のSalesforce認定資格、問題数、模試対応状況、学習時間、試験情報を一覧で確認できます。",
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
      <div className="mb-8 max-w-3xl">
        <p className="text-sm font-bold tracking-wide text-blue-700">
          SALESFORCE CERTIFICATION PORTAL
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
          次のキャリアにつながる資格を探す
        </h1>
        <p className="mt-4 text-base leading-7 text-slate-600">
          ロールや専門領域からSalesforce資格を探し、問題演習と模試で学習を進められます。
        </p>
      </div>
      <CertificationPortal
        items={certifications}
        mode="learning"
        isAuthenticated={Boolean(session?.user?.id)}
        initialVendor={
          typeof params.vendor === "string" ? params.vendor : undefined
        }
      />
    </main>
  );
}
