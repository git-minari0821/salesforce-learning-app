import { deleteCategoryAction } from "@/app/admin/actions";
import { CategoryForm } from "@/features/admin/entity-managers";
import { ConfirmSubmitButton } from "@/features/admin/confirm-submit-button";
import { EmptyState } from "@/components/ui/empty-state";
import { requireEditorOrAdmin } from "@/lib/permissions";
import { listCategories, listCertifications } from "@/services/admin-service";
export default async function Page() {
  const user = await requireEditorOrAdmin();
  const actor = { id: user.id, role: user.role };
  const [items, certifications] = await Promise.all([
    listCategories(actor),
    listCertifications(actor),
  ]);
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 overflow-x-hidden px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold">カテゴリ管理</h1>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {user.role === "ADMIN" ? (
          <CategoryForm items={items} certifications={certifications} />
        ) : (
          <div className="rounded-xl border bg-gray-50 p-5 text-sm text-gray-700">
            EDITORはカテゴリ情報を閲覧できます。変更はADMINのみ可能です。
          </div>
        )}
        <div className="space-y-3">
          {items.length === 0 && (
            <EmptyState
              title="カテゴリがありません"
              description="左のフォームから最初のカテゴリを登録してください。"
            />
          )}
          {items.map((item) => (
            <article key={item.id} className="rounded-xl border bg-white p-4">
              <p className="text-xs text-gray-600">{item.certification.name}</p>
              <h2 className="font-semibold break-words">{item.name}</h2>
              <p className="mt-1 text-xs text-gray-600">
                問題{item._count.questions}
              </p>
              {user.role === "ADMIN" && (
                <form action={deleteCategoryAction} className="mt-3">
                  <input type="hidden" name="id" value={item.id} />
                  <ConfirmSubmitButton />
                </form>
              )}
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
