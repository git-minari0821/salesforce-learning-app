import { CertificationPortal } from "@/features/certifications/certification-portal";
import { requireUser } from "@/lib/permissions";
import { listCertificationPortal } from "@/repositories/certification-repository";
import { listMockExamHistory } from "@/services/mock-exam-service";
import Link from "next/link";

export default async function MockExamsPage({
  searchParams,
}: {
  searchParams: Promise<{ certificationId?: string | string[] }>;
}) {
  const user = await requireUser();
  const certificationId = (await searchParams).certificationId;
  const [items, history] = await Promise.all([
    listCertificationPortal(user.id),
    listMockExamHistory(user.id),
  ]);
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
      <CertificationPortal
        items={items}
        mode="mock"
        isAuthenticated
        initialMockCertificationId={
          typeof certificationId === "string" ? certificationId : undefined
        }
      />
      <section className="mt-14" aria-labelledby="mock-history">
        <h2 id="mock-history" className="text-2xl font-bold">
          模試履歴・スコア推移
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          直近5回の数値を資格別に比較できます。
        </p>
        {!history.length ? (
          <p className="mt-4 rounded-xl border border-dashed p-6 text-sm text-slate-600">
            模試履歴はまだありません。
          </p>
        ) : (
          <div className="mt-4 grid gap-3">
            {history.slice(0, 5).map((item) => (
              <article
                key={item.id}
                className="grid min-w-0 gap-3 rounded-xl border bg-white p-4 sm:grid-cols-[1fr_auto_auto] sm:items-center"
              >
                <div className="min-w-0">
                  <h3 className="font-bold break-words">
                    {item.certification.name}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {item.submittedAt?.toLocaleString("ja-JP")}・{item.mode}
                  </p>
                </div>
                <p className="text-sm">
                  <strong className="text-xl">{item.score}%</strong> / 合格基準{" "}
                  {item.passingScorePercent}%<br />
                  <span className="text-xs">
                    {item.delta === null
                      ? "初回"
                      : `前回比 ${item.delta >= 0 ? "+" : ""}${item.delta}pt`}
                  </span>
                </p>
                <Link
                  href={`/mock-exams/${item.id}/result`}
                  className="inline-flex min-h-11 items-center justify-center rounded-lg border px-4 text-sm font-bold text-blue-800"
                >
                  結果・誤答復習
                </Link>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
