import { AiQuestionGenerator } from "@/features/admin/ai-question-generator";
import { requireAdmin } from "@/lib/permissions";
import { listCategories, listCertifications } from "@/services/admin-service";

export default async function Page() {
  const user = await requireAdmin();
  const actor = { id: user.id, role: user.role };
  const [certifications, categories] = await Promise.all([
    listCertifications(actor),
    listCategories(actor),
  ]);
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 overflow-x-hidden px-4 py-8 sm:px-6">
      <p className="font-medium text-sky-700">Phase 7.5</p>
      <h1 className="mt-1 text-2xl font-bold">AIで問題案を生成</h1>
      <p className="mt-2 text-sm text-gray-600">
        生成結果は必ずDRAFTで保存されます。公開前に公式資料で確認してください。
      </p>
      <div className="mt-6">
        <AiQuestionGenerator
          certifications={certifications.map(({ id, name }) => ({ id, name }))}
          categories={categories.map(({ id, certificationId, name }) => ({
            id,
            certificationId,
            name,
          }))}
        />
      </div>
    </main>
  );
}
