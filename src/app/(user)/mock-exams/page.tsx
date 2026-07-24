import { CertificationPortal } from "@/features/certifications/certification-portal";
import { requireUser } from "@/lib/permissions";
import { listCertificationPortal } from "@/repositories/certification-repository";

export default async function MockExamsPage() {
  const user = await requireUser();
  const items = await listCertificationPortal(user.id);
  return (
    <main className="mx-auto w-full max-w-[92rem] min-w-0 flex-1 overflow-x-hidden px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 max-w-3xl">
        <p className="text-sm font-bold tracking-wide text-blue-700">
          CERTIFICATION MOCK EXAMS
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
          本番を想定した模試に挑戦
        </h1>
        <p className="mt-4 text-base leading-7 text-slate-600">
          公開済み問題から資格別に60問を出題します。開始後はサーバー時刻を基準に制限時間を計測します。
        </p>
      </div>
      <CertificationPortal items={items} mode="mock" />
    </main>
  );
}
