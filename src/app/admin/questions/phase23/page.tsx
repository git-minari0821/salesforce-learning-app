import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Phase24ReviewList } from "@/features/admin/phase24-review-list";
import { requireAdmin } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { getPhase24ReviewData } from "@/services/phase24-review-service";

export default async function Phase23Page({
  searchParams,
}: {
  searchParams: Promise<{ certification?: string; unit?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const unit = Number.parseInt(params.unit ?? "1", 10);
  const data = await getPhase24ReviewData(
    params.certification,
    Number.isFinite(unit) ? unit : 1,
  );
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold">Phase23 公開前レビュー</h1>
      <p className="mt-2 text-sm text-gray-600">
        資格ごとに最大30問単位で確認します。このPhaseでは公開処理を行いません。
      </p>

      <nav aria-label="資格" className="mt-6 flex flex-wrap gap-2">
        {data.certifications.map((certification) => (
          <Link
            key={certification.id}
            href={`/admin/questions/phase23?certification=${encodeURIComponent(certification.slug)}&unit=1`}
            className={cn(
              buttonVariants({
                variant:
                  certification.id === data.selected?.id
                    ? "default"
                    : "outline",
              }),
              "min-h-11",
            )}
          >
            {certification.name}（{certification._count.questions}）
          </Link>
        ))}
      </nav>

      {data.selected ? (
        <>
          <nav aria-label="レビュー単位" className="my-5 flex flex-wrap gap-2">
            {Array.from(
              { length: data.unitCount },
              (_, index) => index + 1,
            ).map((unitNumber) => (
              <Link
                key={unitNumber}
                href={`/admin/questions/phase23?certification=${encodeURIComponent(data.selected!.slug)}&unit=${unitNumber}`}
                className={cn(
                  buttonVariants({
                    variant: unitNumber === data.unit ? "secondary" : "outline",
                  }),
                  "min-h-11 min-w-11",
                )}
              >
                単位 {unitNumber}
              </Link>
            ))}
          </nav>
          <Phase24ReviewList questions={data.questions} />
        </>
      ) : (
        <div className="mt-6 rounded-xl border border-dashed p-6 text-sm">
          Phase23のレビュー対象はありません。
        </div>
      )}
    </main>
  );
}
