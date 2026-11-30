"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { isFreePlanCertification } from "@/lib/billing";
import { cn } from "@/lib/utils";
import { certificationProgressPercent } from "@/features/certifications/certification-progress";
import type { CertificationPortalItem } from "@/features/certifications/certification-portal";
import {
  ALL,
  filterPortalItems,
  groupPortalItemsByVendor,
  listPortalCategories,
  listPortalVendors,
  resolveInitialVendor,
} from "@/features/certifications/portal-filters";
import {
  PortalEmptyState,
  PortalFilterPanel,
} from "@/features/certifications/portal-filter-panel";

/** 一覧で使う項目だけに絞った資格データ。説明・難易度・学習時間は詳細ページで表示する。 */
export type CertificationIndexItem = Pick<
  CertificationPortalItem,
  | "id"
  | "name"
  | "japaneseName"
  | "slug"
  | "category"
  | "vendorSlug"
  | "vendorName"
  | "vendorSortOrder"
  | "isPublished"
  | "publishedQuestionCount"
  | "answeredQuestionCount"
>;

function CertificationRow({
  item,
  isAuthenticated,
}: {
  item: CertificationIndexItem;
  isAuthenticated: boolean;
}) {
  const available = item.isPublished && item.publishedQuestionCount > 0;
  const free = isFreePlanCertification(item.slug);
  const progress = certificationProgressPercent(item);
  // 日本語名を主タイトルにし、英語名は小さな補足にする（日本語名がなければ英語名をタイトルに）
  const hasJapanese = Boolean(
    item.japaneseName && item.japaneseName !== item.name,
  );
  const title = hasJapanese ? item.japaneseName : item.name;

  const content = (
    <span className="min-w-0 flex-1">
      <span
        className="block leading-snug font-semibold break-words text-slate-900"
        data-row-section="title"
      >
        {title}
      </span>
      {hasJapanese && (
        <span
          className="mt-1 block text-xs leading-relaxed break-words text-slate-400"
          data-row-section="english"
        >
          {item.name}
        </span>
      )}
      <span
        className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-relaxed text-slate-500"
        data-row-section="meta"
      >
        <span className="tabular-nums" data-row-section="count">
          {available ? `${item.publishedQuestionCount}問` : "—"}
        </span>
        <span aria-hidden className="text-slate-300">
          ·
        </span>
        <span className={free ? "text-emerald-700" : "text-violet-700"}>
          {free ? "Free予定" : "Pro予定"}
        </span>
        <span aria-hidden className="text-slate-300">
          ·
        </span>
        <span className={available ? "text-sky-700" : undefined}>
          {available ? "公開中" : "Coming Soon"}
        </span>
        {isAuthenticated && (
          <>
            <span aria-hidden className="text-slate-300">
              ·
            </span>
            <span
              className="inline-flex items-center gap-1.5"
              data-row-section="progress"
            >
              学習進捗
              <span
                className="h-1 w-10 overflow-hidden rounded-full bg-slate-100"
                role="progressbar"
                aria-label={`${item.name}の学習進捗`}
                aria-valuenow={progress}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <span
                  className="block h-full rounded-full bg-blue-500"
                  style={{ width: `${progress}%` }}
                />
              </span>
              <span className="tabular-nums">{progress}%</span>
            </span>
          </>
        )}
      </span>
    </span>
  );

  const rowClass = "flex items-center gap-4 px-5 py-4";

  // 詳細ページは公開済みの資格だけを表示するため、未公開（Coming Soon）はリンクにしない
  return (
    <li className="min-w-0" data-testid="certification-row">
      {item.isPublished ? (
        <Link
          href={`/certifications/${item.id}`}
          className={cn(
            rowClass,
            "group rounded-xl transition hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-sky-600",
          )}
        >
          {content}
          <ChevronRight
            aria-hidden
            className="size-4 shrink-0 text-slate-300 group-hover:text-sky-700"
          />
        </Link>
      ) : (
        <div className={cn(rowClass, "opacity-70")} aria-disabled>
          {content}
          <span aria-hidden className="size-4 shrink-0" />
        </div>
      )}
    </li>
  );
}

export function CertificationIndex({
  items,
  isAuthenticated,
  initialVendor,
}: {
  items: CertificationIndexItem[];
  isAuthenticated: boolean;
  initialVendor?: string;
}) {
  const vendors = useMemo(() => listPortalVendors(items), [items]);
  const [query, setQuery] = useState("");
  const [vendor, setVendor] = useState(() =>
    resolveInitialVendor(initialVendor, vendors),
  );
  const [category, setCategory] = useState(ALL);
  const categories = useMemo(
    () => listPortalCategories(items, vendor),
    [items, vendor],
  );
  const groups = useMemo(
    () =>
      groupPortalItemsByVendor(
        filterPortalItems(items, { vendor, category, query }),
      ),
    [category, items, query, vendor],
  );
  const total = groups.reduce((sum, group) => sum + group.count, 0);

  return (
    <>
      <PortalFilterPanel
        query={query}
        onQueryChange={setQuery}
        vendors={vendors}
        vendor={vendor}
        onVendorChange={(value) => {
          setVendor(value);
          setCategory(ALL);
        }}
        categories={categories}
        category={category}
        onCategoryChange={setCategory}
      />

      <p className="mt-6 text-sm text-slate-600" aria-live="polite">
        {total}資格を表示中
      </p>

      <div className="mt-6 space-y-14">
        {groups.map((group) => (
          <section
            key={group.slug}
            aria-labelledby={`vendor-${group.slug}`}
            data-testid="vendor-group"
          >
            <h2
              id={`vendor-${group.slug}`}
              className="flex items-baseline gap-3 border-b-2 border-slate-900 pb-2 text-xl font-bold text-slate-950 sm:text-2xl"
            >
              {group.name}
              <span className="text-sm font-semibold text-slate-500">
                {group.count}資格
              </span>
            </h2>
            {/* 広い画面ではカテゴリのブロックを2段組にして、50資格規模でも一覧性を保つ */}
            <div className="mt-8 gap-x-10 xl:columns-2">
              {group.categories.map((entry) => (
                <section
                  key={entry.key}
                  aria-labelledby={`category-${entry.key}`}
                  className="mb-10 break-inside-avoid"
                >
                  <h3
                    id={`category-${entry.key}`}
                    className="mb-4 flex items-baseline gap-2 border-l-4 border-blue-700 pl-3 text-base font-bold text-slate-800"
                  >
                    {entry.name}
                    <span className="text-xs font-medium text-slate-500">
                      {entry.items.length}資格
                    </span>
                  </h3>
                  <ul className="grid divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
                    {entry.items.map((item) => (
                      <CertificationRow
                        key={item.id}
                        item={item}
                        isAuthenticated={isAuthenticated}
                      />
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          </section>
        ))}
      </div>

      {!groups.length && (
        <PortalEmptyState
          onClear={() => {
            setQuery("");
            setVendor(ALL);
            setCategory(ALL);
          }}
        />
      )}
    </>
  );
}
