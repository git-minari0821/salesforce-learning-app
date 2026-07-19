"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

type Role = "USER" | "EDITOR" | "ADMIN";
type Audit = {
  id: string;
  actionType: string;
  previousRole: Role;
  newRole: Role;
  previousIsActive: boolean;
  newIsActive: boolean;
  note: string | null;
  createdAt: string;
  actor: { name: string | null };
};
type UserItem = {
  id: string;
  name: string | null;
  email: string | null;
  role: Role;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  version: number;
  roleChangesReceived: Audit[];
};
type Pending = { user: UserItem; role: Role; isActive: boolean };

export function UserManager({
  actorId,
  filters,
  result,
}: {
  actorId: string;
  filters: { q: string; role?: Role; active?: "true" | "false"; page: number };
  result: { items: UserItem[]; total: number; page: number; pages: number };
}) {
  const router = useRouter();
  const toast = useToast();
  const [pending, setPending] = useState<Pending>();
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState<string>();
  async function save() {
    if (!pending || saving) return;
    setSaving(true);
    try {
      const response = await fetch("/api/admin/users", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: pending.user.id,
          role: pending.role,
          isActive: pending.isActive,
          version: pending.user.version,
        }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "UPDATE_FAILED");
      toast("ユーザー権限を更新しました");
      setPending(undefined);
      router.refresh();
    } catch (error) {
      toast(
        error instanceof Error
          ? `更新できませんでした（${error.message}）`
          : "更新できませんでした",
        "error",
      );
    } finally {
      setSaving(false);
    }
  }
  const query = (page: number) => {
    const p = new URLSearchParams();
    if (filters.q) p.set("q", filters.q);
    if (filters.role) p.set("role", filters.role);
    if (filters.active) p.set("active", filters.active);
    p.set("page", String(page));
    return `?${p}`;
  };
  return (
    <main className="mx-auto w-full max-w-6xl min-w-0 overflow-x-hidden px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-sky-700">ADMIN限定</p>
          <h1 className="mt-1 text-2xl font-bold sm:text-3xl">
            ユーザー・権限管理
          </h1>
        </div>
        <p className="text-sm text-gray-600">{result.total}件</p>
      </div>
      <form
        className="mt-6 grid gap-3 rounded-xl border bg-white p-4 sm:grid-cols-4"
        method="get"
      >
        <label className="sm:col-span-2">
          <span className="text-sm font-medium">名前・メール検索</span>
          <input
            name="q"
            defaultValue={filters.q}
            className="mt-1 min-h-11 w-full rounded-lg border px-3"
          />
        </label>
        <label>
          <span className="text-sm font-medium">ロール</span>
          <select
            name="role"
            defaultValue={filters.role ?? ""}
            className="mt-1 min-h-11 w-full rounded-lg border px-3"
          >
            <option value="">すべて</option>
            <option>USER</option>
            <option>EDITOR</option>
            <option>ADMIN</option>
          </select>
        </label>
        <label>
          <span className="text-sm font-medium">状態</span>
          <select
            name="active"
            defaultValue={filters.active ?? ""}
            className="mt-1 min-h-11 w-full rounded-lg border px-3"
          >
            <option value="">すべて</option>
            <option value="true">有効</option>
            <option value="false">無効</option>
          </select>
        </label>
        <Button type="submit" className="min-h-11 sm:col-start-4">
          検索
        </Button>
      </form>
      {!result.items.length ? (
        <div className="mt-6">
          <EmptyState
            title="ユーザーが見つかりません"
            description="検索条件を変更してください。"
          />
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {result.items.map((user) => (
            <article
              key={user.id}
              className="min-w-0 rounded-xl border bg-white p-4 sm:p-5"
            >
              <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1.5fr)_8rem_7rem_11rem]">
                <div className="min-w-0">
                  <h2 className="font-semibold break-words">
                    {user.name || "名前未設定"}
                  </h2>
                  <p className="mt-1 text-sm break-all text-gray-600">
                    {user.email || "メール未設定"}
                  </p>
                  <p className="mt-2 text-xs text-gray-500">
                    登録 {new Date(user.createdAt).toLocaleString("ja-JP")} /
                    最終ログイン{" "}
                    {user.lastLoginAt
                      ? new Date(user.lastLoginAt).toLocaleString("ja-JP")
                      : "未記録"}
                  </p>
                </div>
                <label>
                  <span className="text-xs font-medium">ロール</span>
                  <select
                    aria-label={`${user.email ?? user.id}のロール`}
                    className="mt-1 min-h-11 w-full rounded-lg border px-2"
                    defaultValue={user.role}
                    disabled={user.id === actorId}
                    onChange={(event) =>
                      setPending({
                        user,
                        role: event.target.value as Role,
                        isActive: user.isActive,
                      })
                    }
                  >
                    <option>USER</option>
                    <option>EDITOR</option>
                    <option>ADMIN</option>
                  </select>
                </label>
                <div>
                  <span className="text-xs font-medium">状態</span>
                  <p
                    className={cn(
                      "mt-1 flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold",
                      user.isActive
                        ? "bg-emerald-50 text-emerald-800"
                        : "bg-red-50 text-red-800",
                    )}
                  >
                    {user.isActive ? "有効" : "無効"}
                  </p>
                </div>
                <div className="flex flex-col gap-2">
                  <Button
                    type="button"
                    variant={user.isActive ? "destructive" : "outline"}
                    className="min-h-11"
                    disabled={user.id === actorId}
                    onClick={() =>
                      setPending({
                        user,
                        role: user.role,
                        isActive: !user.isActive,
                      })
                    }
                  >
                    {user.isActive ? "無効化" : "再有効化"}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className="min-h-11"
                    onClick={() =>
                      setExpanded(expanded === user.id ? undefined : user.id)
                    }
                  >
                    監査履歴
                  </Button>
                </div>
              </div>
              {expanded === user.id && (
                <div className="mt-4 border-t pt-4">
                  <h3 className="text-sm font-semibold">直近の変更履歴</h3>
                  {!user.roleChangesReceived.length ? (
                    <p className="mt-2 text-sm text-gray-500">
                      変更履歴はありません。
                    </p>
                  ) : (
                    <ul className="mt-2 space-y-2 text-sm">
                      {user.roleChangesReceived.map((log) => (
                        <li
                          key={log.id}
                          className="rounded-lg bg-gray-50 p-3 break-words"
                        >
                          <strong>{log.actionType}</strong>：{log.previousRole}{" "}
                          → {log.newRole} /{" "}
                          {log.previousIsActive ? "有効" : "無効"} →{" "}
                          {log.newIsActive ? "有効" : "無効"}
                          <span className="mt-1 block text-xs text-gray-500">
                            {new Date(log.createdAt).toLocaleString("ja-JP")} /
                            操作者 {log.actor.name || "管理者"}
                          </span>
                          {log.note && (
                            <span className="mt-1 block">{log.note}</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
      <nav
        aria-label="ページネーション"
        className="mt-6 flex items-center justify-center gap-3"
      >
        {result.page > 1 && (
          <Link
            className={buttonVariants({ variant: "outline" })}
            href={query(result.page - 1)}
          >
            前へ
          </Link>
        )}
        <span className="text-sm">
          {result.page} / {result.pages}
        </span>
        {result.page < result.pages && (
          <Link
            className={buttonVariants({ variant: "outline" })}
            href={query(result.page + 1)}
          >
            次へ
          </Link>
        )}
      </nav>
      {pending && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="user-confirm-title"
        >
          <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
            <h2 id="user-confirm-title" className="text-lg font-bold">
              権限変更の確認
            </h2>
            <p className="mt-3 text-sm leading-6 break-words">
              {pending.user.email || "対象ユーザー"}を「{pending.role}・
              {pending.isActive ? "有効" : "無効"}
              」へ変更します。よろしいですか？
            </p>
            {(pending.role === "ADMIN" || pending.user.role === "ADMIN") && (
              <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
                ADMIN権限の付与・解除を伴う重要な変更です。
              </p>
            )}
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                className="min-h-11"
                disabled={saving}
                onClick={() => setPending(undefined)}
              >
                キャンセル
              </Button>
              <Button
                type="button"
                className="min-h-11"
                disabled={saving}
                onClick={() => void save()}
              >
                {saving ? "更新中…" : "変更を確定"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
