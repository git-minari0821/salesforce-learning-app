/**
 * 資格ポータルの「ベンダー → カテゴリ」2階層の絞り込み。
 * クライアントコンポーネントから使う純粋関数で、DBやUIに依存しない。
 */

export const ALL = "すべて";

/**
 * カテゴリの表示順。入門（Foundational / Fundamentals）→ Salesforce のロール系 → 上位（Professional / Expert / Specialty）。
 * ここにないカテゴリは後ろへ名前順で並べる。
 */
export const KNOWN_CATEGORY_ORDER = [
  "Foundational",
  "Fundamentals",
  "Associate",
  "Administrator",
  "Developer",
  "Architect",
  "Consultant",
  "Marketing",
  "AI",
  "Data",
  "Designer",
  "Professional",
  "Expert",
  "Specialty",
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

/**
 * 英語表記の資格名に、日本語で検索されやすいカタカナ読みを補う。
 * Salesforce の japaneseName は「Salesforce 認定 Administrator」のように英語のままなので、
 * 「アドミニストレーター」で探してもヒットしなかった。
 */
const KATAKANA_ALIASES: readonly (readonly [RegExp, string])[] = [
  [/administrator/, "アドミニストレーター アドミン 管理者"],
  [/developer/, "デベロッパー ディベロッパー 開発者"],
  [/architect/, "アーキテクト"],
  [/consultant/, "コンサルタント"],
  [/specialist/, "スペシャリスト"],
  [/designer/, "デザイナー"],
  [/foundations?/, "ファンデーション ファウンデーション"],
  [/fundamentals/, "ファンダメンタルズ 基礎"],
  [/practitioner/, "プラクティショナー"],
  [/platform/, "プラットフォーム"],
  [/app ?builder/, "アプリビルダー"],
  [/javascript/, "ジャバスクリプト"],
  [/cloud/, "クラウド"],
  [/digital/, "デジタル"],
  [/leader/, "リーダー"],
  [/marketing/, "マーケティング"],
  [/engagement/, "エンゲージメント"],
  [/sales/, "セールス"],
  [/service/, "サービス"],
  [/experience/, "エクスペリエンス"],
  [/field/, "フィールド"],
  [/data/, "データ"],
  [/integration/, "インテグレーション 連携"],
  [/sharing/, "シェアリング 共有"],
  [/visibility/, "ビジビリティ"],
  [/identity/, "アイデンティティ"],
  [/access/, "アクセス"],
  [/management/, "マネジメント"],
  [/analytics/, "アナリティクス"],
  [/einstein/, "アインシュタイン"],
  [/discovery/, "ディスカバリー"],
  [/strategy/, "ストラテジー"],
  [/agentforce/, "エージェントフォース"],
  [/azure/, "アジュール アズール"],
  [/salesforce/, "セールスフォース"],
  [/google/, "グーグル"],
  [/microsoft/, "マイクロソフト"],
];

/**
 * 検索用の正規化。全角/半角（NFKC）・大文字小文字・ひらがな/カタカナ・
 * 空白や中黒・括弧・長音の揺れを吸収する。
 */
export function normalizeSearchText(value: string): string {
  return value
    .normalize("NFKC")
    .toLocaleLowerCase("ja")
    .replace(/[ぁ-ゖ]/g, (char) =>
      String.fromCharCode(char.charCodeAt(0) + 0x60),
    )
    .replace(/[\s・\-ー‐―()（）:：]/g, "");
}

/** 資格1件の検索対象文字列（英語名・日本語名・ベンダー名・カタカナ読み）。 */
export function buildPortalSearchText(item: PortalFilterItem): string {
  const source = `${item.name} ${item.japaneseName ?? ""} ${item.vendorName}`;
  const lower = source.toLowerCase();
  const aliases = KATAKANA_ALIASES.filter(([pattern]) =>
    pattern.test(lower),
  ).map(([, alias]) => alias);
  return normalizeSearchText([source, ...aliases].join(" "));
}

/** 空白区切りの語をすべて含む資格だけを残す（AND 検索）。 */
export function filterPortalItems<T extends PortalFilterItem>(
  items: T[],
  filters: { vendor: string; category: string; query: string },
): T[] {
  const needles = filters.query
    .split(/[\s　]+/)
    .map(normalizeSearchText)
    .filter(Boolean);
  return items.filter((item) => {
    if (filters.vendor !== ALL && item.vendorSlug !== filters.vendor)
      return false;
    if (filters.category !== ALL && item.category !== filters.category)
      return false;
    if (!needles.length) return true;
    const haystack = buildPortalSearchText(item);
    return needles.every((needle) => haystack.includes(needle));
  });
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

export type PortalVendorGroup<T> = {
  slug: string;
  name: string;
  count: number;
  categories: { key: string; name: string; items: T[] }[];
};

/**
 * 資格一覧（インデックス表示）用の「ベンダー見出し → カテゴリ小見出し」2階層。
 * count は絞り込み後にそのベンダーで表示される資格数。
 */
export function groupPortalItemsByVendor<T extends PortalFilterItem>(
  items: T[],
): PortalVendorGroup<T>[] {
  return listPortalVendors(items).map((entry) => {
    const vendorItems = items.filter((item) => item.vendorSlug === entry.slug);
    return {
      slug: entry.slug,
      name: entry.name,
      count: vendorItems.length,
      categories: listPortalCategories(vendorItems, ALL).map((category) => ({
        key: `${entry.slug}-${category}`,
        name: category,
        items: vendorItems.filter((item) => item.category === category),
      })),
    };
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
