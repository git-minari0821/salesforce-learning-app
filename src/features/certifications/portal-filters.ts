/**
 * 資格ポータルの「ベンダー → カテゴリ」2階層の絞り込み。
 * クライアントコンポーネントから使う純粋関数で、DBやUIに依存しない。
 */

export const ALL = "すべて";

/** Salesforce の既知カテゴリの表示順。ここにないカテゴリは後ろへ名前順で並べる。 */
export const KNOWN_CATEGORY_ORDER = [
  "Associate",
  "Administrator",
  "Developer",
  "Architect",
  "Consultant",
  "Marketing",
  "AI",
  "Data",
  "Designer",
] as const;

export type PortalFilterItem = {
  name: string;
  japaneseName: string | null;
  category: string;
  vendorSlug: string;
  vendorName: string;
  vendorSortOrder: number;
};

export type PortalVendor = { slug: string; name: string };

export function listPortalVendors(items: PortalFilterItem[]): PortalVendor[] {
  const vendors = new Map<string, PortalFilterItem>();
  for (const item of items)
    if (!vendors.has(item.vendorSlug)) vendors.set(item.vendorSlug, item);
  return [...vendors.values()]
    .sort(
      (a, b) =>
        a.vendorSortOrder - b.vendorSortOrder ||
        a.vendorName.localeCompare(b.vendorName, "ja"),
    )
    .map(({ vendorSlug, vendorName }) => ({
      slug: vendorSlug,
      name: vendorName,
    }));
}

export function listPortalCategories(
  items: PortalFilterItem[],
  vendor: string,
): string[] {
  const present = new Set(
    items
      .filter((item) => vendor === ALL || item.vendorSlug === vendor)
      .map((item) => item.category),
  );
  const known: string[] = KNOWN_CATEGORY_ORDER.filter((name) =>
    present.has(name),
  );
  const others = [...present]
    .filter((name) => !known.includes(name))
    .sort((a, b) => a.localeCompare(b, "ja"));
  return [...known, ...others];
}

export function filterPortalItems<T extends PortalFilterItem>(
  items: T[],
  filters: { vendor: string; category: string; query: string },
): T[] {
  const needle = filters.query.trim().toLocaleLowerCase("ja");
  return items.filter(
    (item) =>
      (filters.vendor === ALL || item.vendorSlug === filters.vendor) &&
      (filters.category === ALL || item.category === filters.category) &&
      (!needle ||
        `${item.name} ${item.japaneseName ?? ""} ${item.vendorName}`
          .toLocaleLowerCase("ja")
          .includes(needle)),
  );
}

/** 表示グループ。複数ベンダーを同時に表示するときは見出しにベンダー名を付ける。 */
export function groupPortalItems<T extends PortalFilterItem>(
  items: T[],
  vendor: string,
): { key: string; title: string; items: T[] }[] {
  const vendors = listPortalVendors(items);
  const showVendor = vendor === ALL && vendors.length > 1;
  return vendors.flatMap((entry) => {
    const vendorItems = items.filter((item) => item.vendorSlug === entry.slug);
    return listPortalCategories(vendorItems, ALL).map((category) => ({
      key: `${entry.slug}-${category}`,
      title: showVendor ? `${entry.name} / ${category}` : category,
      items: vendorItems.filter((item) => item.category === category),
    }));
  });
}

/** URL の ?vendor= を検証する。存在しないベンダーは「すべて」に戻す。 */
export function resolveInitialVendor(
  requested: string | undefined,
  vendors: PortalVendor[],
): string {
  return requested && vendors.some((vendor) => vendor.slug === requested)
    ? requested
    : ALL;
}
