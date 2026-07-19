import { MockExamCatalog } from "@/features/mock-exam/mock-exam-catalog";
import { requireUser } from "@/lib/permissions";
import { listMockExamCatalog } from "@/services/mock-exam-service";

export default async function MockExamsPage() {
  await requireUser();
  const items = await listMockExamCatalog();
  return (
    <main className="mx-auto w-full max-w-6xl min-w-0 flex-1 overflow-x-hidden px-4 py-8 sm:px-6">
      <p className="text-sm font-semibold text-sky-700">本番試験形式</p>
      <h1 className="mt-1 text-2xl font-bold sm:text-3xl">模試モード</h1>
      <p className="mt-3 max-w-3xl text-sm leading-6 text-gray-600">
        制限時間内に全問題へ挑戦します。問題・解説はオリジナル学習コンテンツであり、実際の試験問題や試験ダンプではありません。
      </p>
      <div className="mt-6">
        <MockExamCatalog items={items} />
      </div>
    </main>
  );
}
