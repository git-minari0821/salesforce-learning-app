import Link from "next/link";
import { archiveQuestionAction } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { ConfirmSubmitButton } from "@/features/admin/confirm-submit-button";
import { EmptyState } from "@/components/ui/empty-state";
import { CsvExportSelector } from "@/features/admin/csv-export-selector";
import { requireEditorOrAdmin } from "@/lib/permissions";
import {
  listAdminQuestions,
  listCategories,
  listCertifications,
} from "@/services/admin-service";
const allowedStatus = ["DRAFT", "IN_REVIEW", "PUBLISHED", "ARCHIVED"];
const allowedDifficulty = ["EASY", "MEDIUM", "HARD"];
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const user = await requireEditorOrAdmin();
  const actor = { id: user.id, role: user.role };
  const raw = await searchParams;
  const filters = {
    q: (raw.q ?? "").slice(0, 200),
    certificationId: raw.certificationId ?? "",
    categoryId: raw.categoryId ?? "",
    status: allowedStatus.includes(raw.status ?? "") ? (raw.status ?? "") : "",
    difficulty: allowedDifficulty.includes(raw.difficulty ?? "")
      ? (raw.difficulty ?? "")
      : "",
    stale: raw.stale === "true",
    page: Math.max(1, Number(raw.page) || 1),
  };
  const [result, certs, categories] = await Promise.all([
    listAdminQuestions(actor, filters),
    listCertifications(actor),
    listCategories(actor),
  ]);
  const href = (page: number) => {
    const q = new URLSearchParams({
      ...filters,
      page: String(page),
      stale: String(filters.stale),
    });
    return `/admin/questions?${q}`;
  };
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 overflow-x-hidden px-4 py-8 sm:px-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">問題管理</h1>
        <Button className="h-11" render={<Link href="/admin/questions/new" />}>
          新規登録
        </Button>
      </div>
      {user.role === "ADMIN" && (
        <div className="mt-3 flex flex-wrap gap-x-4">
          <Link
            className="inline-flex min-h-11 items-center font-medium text-sky-700 underline underline-offset-4"
            href="/admin/questions/ai-generate"
          >
            AIで問題案を生成
          </Link>
          <Link
            className="inline-flex min-h-11 items-center font-medium text-sky-700 underline underline-offset-4"
            href="/admin/questions/csv"
          >
            CSVをインポート
          </Link>
        </div>
      )}
      <form className="mt-5 grid gap-3 rounded-xl border bg-white p-4 sm:grid-cols-2 lg:grid-cols-6">
        <input
          className="h-11 min-w-0 rounded-lg border px-3 lg:col-span-2"
          name="q"
          defaultValue={filters.q}
          placeholder="問題文を検索"
        />
        <select
          className="h-11 min-w-0 rounded-lg border px-2"
          name="certificationId"
          defaultValue={filters.certificationId}
        >
          <option value="">全資格</option>
          {certs.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </select>
        <select
          className="h-11 min-w-0 rounded-lg border px-2"
          name="categoryId"
          defaultValue={filters.categoryId}
        >
          <option value="">全カテゴリ</option>
          {categories.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </select>
        <select
          className="h-11 rounded-lg border px-2"
          name="status"
          defaultValue={filters.status}
        >
          <option value="">全状態</option>
          {allowedStatus.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <select
          className="h-11 rounded-lg border px-2"
          name="difficulty"
          defaultValue={filters.difficulty}
        >
          <option value="">全難易度</option>
          {allowedDifficulty.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <label className="flex min-h-11 items-center gap-2">
          <input
            type="checkbox"
            name="stale"
            value="true"
            defaultChecked={filters.stale}
          />
          要更新のみ
        </label>
        <Button className="h-11 lg:col-span-5">検索・絞り込み</Button>
      </form>
      <p className="mt-5 text-sm">
        {result.total}件・{result.page}/{result.pages}ページ
      </p>
      <div className="mt-3">
        {user.role === "ADMIN" && (
          <CsvExportSelector
            items={result.items.map((item) => ({
              id: item.id,
              text: item.questionText,
            }))}
            query={`?${new URLSearchParams({ q: filters.q, certificationId: filters.certificationId, categoryId: filters.categoryId, status: filters.status, difficulty: filters.difficulty })}`}
          />
        )}
      </div>
      <div className="mt-3 space-y-3">
        {result.items.length === 0 && (
          <EmptyState
            title="条件に一致する問題がありません"
            description="検索条件を変更するか、新しい問題を登録してください。"
            action={
              <Link
                href="/admin/questions/new"
                className="font-medium text-sky-700 underline underline-offset-4"
              >
                問題を新規登録
              </Link>
            }
          />
        )}
        {result.items.map((item) => (
          <article
            key={item.id}
            className="min-w-0 rounded-xl border bg-white p-4"
          >
            <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <p className="text-xs text-gray-600">
                  {item.certification.name} / {item.category.name}
                </p>
                <h2 className="mt-1 leading-6 font-medium break-words">
                  {item.questionText}
                </h2>
                <p className="mt-2 text-xs text-gray-600">
                  {item.questionType}・{item.difficulty}・{item.status}・v
                  {item.version}
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button
                  className="h-11"
                  variant="outline"
                  render={<Link href={`/admin/questions/${item.id}/edit`} />}
                >
                  編集
                </Button>
                {user.role === "ADMIN" && (
                  <form action={archiveQuestionAction}>
                    <input type="hidden" name="id" value={item.id} />
                    <ConfirmSubmitButton label="アーカイブ" />
                  </form>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
      <nav className="mt-6 flex justify-center gap-3">
        <Button
          className="h-11"
          variant="outline"
          disabled={result.page <= 1}
          render={
            result.page > 1 ? <Link href={href(result.page - 1)} /> : undefined
          }
        >
          前へ
        </Button>
        <Button
          className="h-11"
          variant="outline"
          disabled={result.page >= result.pages}
          render={
            result.page < result.pages ? (
              <Link href={href(result.page + 1)} />
            ) : undefined
          }
        >
          次へ
        </Button>
      </nav>
    </main>
  );
}
