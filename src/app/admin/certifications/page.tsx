import { deleteCertificationAction } from "@/app/admin/actions";
import { CertificationForm } from "@/features/admin/entity-managers";
import { ConfirmSubmitButton } from "@/features/admin/confirm-submit-button";
import { EmptyState } from "@/components/ui/empty-state";
import { requireEditorOrAdmin } from "@/lib/permissions";
import { listCertifications } from "@/services/admin-service";
export default async function Page() {
  const user = await requireEditorOrAdmin();
  const items = await listCertifications({ id: user.id, role: user.role });
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 overflow-x-hidden px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold">資格管理</h1>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {user.role === "ADMIN" ? (
          <CertificationForm items={items} />
        ) : (
          <div className="rounded-xl border bg-gray-50 p-5 text-sm text-gray-700">
            EDITORは資格情報を閲覧できます。変更はADMINのみ可能です。
          </div>
        )}
        <div className="space-y-3">
          {items.length === 0 && (
            <EmptyState
              title="資格がありません"
              description="左のフォームから最初の資格を登録してください。"
            />
          )}
          {items.map((item) => (
            <article key={item.id} className="rounded-xl border bg-white p-4">
              <h2 className="font-semibold break-words">{item.name}</h2>
              <p className="mt-1 text-xs break-all text-gray-600">
                {item.slug}・カテゴリ{item._count.categories}・問題
                {item._count.questions}
              </p>
              {user.role === "ADMIN" && (
                <form action={deleteCertificationAction} className="mt-3">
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
