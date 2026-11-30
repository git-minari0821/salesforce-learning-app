"use client";

import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  ALL,
  type PortalVendor,
} from "@/features/certifications/portal-filters";

/**
 * 資格一覧・模試ページ共通の絞り込みパネル（検索・ベンダー・カテゴリ）。
 *
 * 検索欄・ベンダー・カテゴリを縦に固定配置する。以前は横2列（右列 auto 幅）で、
 * ベンダー切替でカテゴリ数が変わると右列の幅が変わり、検索欄とボタンの位置が動いていた。
 * 各行は1行固定（はみ出す分は横スクロール）なので、高さも変わらない。
 */
export function PortalFilterPanel({
  query,
  onQueryChange,
  vendors,
  vendor,
  onVendorChange,
  categories,
  category,
  onCategoryChange,
  className,
}: {
  query: string;
  onQueryChange: (value: string) => void;
  vendors: PortalVendor[];
  vendor: string;
  onVendorChange: (value: string) => void;
  categories: string[];
  category: string;
  onCategoryChange: (value: string) => void;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-3xl border border-sky-100 bg-gradient-to-br from-sky-50 via-white to-blue-50 p-5 shadow-sm sm:p-7",
        className,
      )}
    >
      <div className="grid gap-4" data-testid="portal-filter-panel">
        <label className="block max-w-2xl">
          <span className="mb-2 block text-sm font-semibold text-slate-700">
            資格名で検索
          </span>
          <span className="relative block">
            <Search className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
              placeholder="例: アドミニストレーター、クラウドプラクティショナー、AZ-900"
              className="min-h-12 w-full rounded-xl border border-slate-200 bg-white pr-4 pl-12 outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-100"
            />
          </span>
        </label>
        <div className="min-w-0 space-y-4">
          {vendors.length > 1 && (
            <div>
              <p className="mb-2 text-sm font-semibold text-slate-700">
                ベンダー
              </p>
              <div className="flex h-14 max-w-full [scrollbar-width:thin] flex-nowrap items-start gap-2 overflow-x-auto overflow-y-hidden">
                {[{ slug: ALL, name: ALL }, ...vendors].map((entry) => (
                  <button
                    key={entry.slug}
                    type="button"
                    onClick={() => onVendorChange(entry.slug)}
                    aria-pressed={vendor === entry.slug}
                    className={cn(
                      "min-h-11 shrink-0 rounded-xl border px-4 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600",
                      vendor === entry.slug
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-sky-50",
                    )}
                  >
                    {entry.name}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div>
            <p className="mb-2 text-sm font-semibold text-slate-700">
              カテゴリ
            </p>
            <div className="flex h-14 max-w-full [scrollbar-width:thin] flex-nowrap items-start gap-2 overflow-x-auto overflow-y-hidden">
              {[ALL, ...categories].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => onCategoryChange(value)}
                  aria-pressed={category === value}
                  className={cn(
                    "min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600",
                    category === value
                      ? "border-blue-700 bg-blue-700 text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-sky-50",
                  )}
                >
                  {value}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** 絞り込み結果が0件のときの空状態。 */
export function PortalEmptyState({ onClear }: { onClear: () => void }) {
  return (
    <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
      <Search className="mx-auto size-8 text-slate-400" />
      <p className="mt-3 font-semibold text-slate-700">
        条件に一致する資格がありません
      </p>
      <button
        type="button"
        className="mt-3 min-h-11 text-sm font-semibold text-blue-700 underline"
        onClick={onClear}
      >
        検索条件をクリア
      </button>
    </div>
  );
}
