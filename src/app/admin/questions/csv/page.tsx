import { CsvImportManager } from "@/features/admin/csv-import-manager";
import { requireAdmin } from "@/lib/permissions";

export default async function Page() {
  await requireAdmin();
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 overflow-x-hidden px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold">問題CSVインポート</h1>
      <p className="mt-2 text-sm text-gray-600">
        登録前に行単位で検証します。CSVを理由にレビュー済みにはなりません。
      </p>
      <div className="mt-6">
        <CsvImportManager />
      </div>
    </main>
  );
}
