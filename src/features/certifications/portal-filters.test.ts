import { describe, expect, it } from "vitest";
import {
  ALL,
  filterPortalItems,
  groupPortalItems,
  groupPortalItemsByVendor,
  listPortalCategories,
  listPortalVendors,
  normalizeSearchText,
  resolveInitialVendor,
} from "./portal-filters";

const item = (
  name: string,
  category: string,
  vendorSlug = "salesforce",
  vendorName = "Salesforce",
  vendorSortOrder = 10,
) => ({
  name,
  japaneseName: null,
  category,
  vendorSlug,
  vendorName,
  vendorSortOrder,
});

const items = [
  item("Platform Developer I", "Developer"),
  item("Administrator", "Administrator"),
  item("Cloud Practitioner", "Foundational", "aws", "AWS", 20),
  item("Platform Foundations", "Associate"),
];

describe("portal vendor filters", () => {
  it("lists vendors by sort order", () => {
    expect(listPortalVendors(items)).toEqual([
      { slug: "salesforce", name: "Salesforce" },
      { slug: "aws", name: "AWS" },
    ]);
  });

  it("lists categories for the selected vendor in known order", () => {
    expect(listPortalCategories(items, "salesforce")).toEqual([
      "Associate",
      "Administrator",
      "Developer",
    ]);
    expect(listPortalCategories(items, "aws")).toEqual(["Foundational"]);
  });

  it("filters by vendor, category and query", () => {
    expect(
      filterPortalItems(items, { vendor: "aws", category: ALL, query: "" }),
    ).toHaveLength(1);
    expect(
      filterPortalItems(items, {
        vendor: "salesforce",
        category: "Developer",
        query: "",
      }).map(({ name }) => name),
    ).toEqual(["Platform Developer I"]);
    expect(
      filterPortalItems(items, { vendor: ALL, category: ALL, query: "aws" }),
    ).toHaveLength(1);
  });

  it("prefixes group titles with the vendor only when several are shown", () => {
    expect(groupPortalItems(items, ALL).map(({ title }) => title)).toEqual([
      "Salesforce / Associate",
      "Salesforce / Administrator",
      "Salesforce / Developer",
      "AWS / Foundational",
    ]);
    const salesforceOnly = items.filter(
      ({ vendorSlug }) => vendorSlug === "salesforce",
    );
    expect(groupPortalItems(salesforceOnly, ALL)[0].title).toBe("Associate");
  });

  it("groups the index by vendor with counts, then by category", () => {
    const groups = groupPortalItemsByVendor(items);
    expect(
      groups.map(({ name, count, categories }) => ({
        name,
        count,
        categories: categories.map(({ name }) => name),
      })),
    ).toEqual([
      {
        name: "Salesforce",
        count: items.filter(({ vendorSlug }) => vendorSlug === "salesforce")
          .length,
        categories: ["Associate", "Administrator", "Developer"],
      },
      { name: "AWS", count: 1, categories: ["Foundational"] },
    ]);
    expect(
      groups.flatMap(({ categories }) =>
        categories.flatMap(({ items }) => items),
      ),
    ).toHaveLength(items.length);
  });

  it("falls back to all vendors for unknown query values", () => {
    const vendors = listPortalVendors(items);
    expect(resolveInitialVendor("aws", vendors)).toBe("aws");
    expect(resolveInitialVendor("nope", vendors)).toBe(ALL);
    expect(resolveInitialVendor(undefined, vendors)).toBe(ALL);
  });
});

describe("portal search with Japanese names", () => {
  // 本番 DB と同じ name / japaneseName の組み合わせ
  const real = [
    {
      name: "Salesforce Certified Administrator",
      japaneseName: "Salesforce 認定 Administrator",
      category: "Administrator",
      vendorSlug: "salesforce",
      vendorName: "Salesforce",
      vendorSortOrder: 10,
    },
    {
      name: "Salesforce Certified Platform Administrator II",
      japaneseName: "Salesforce 認定 Platform Administrator II",
      category: "Administrator",
      vendorSlug: "salesforce",
      vendorName: "Salesforce",
      vendorSortOrder: 10,
    },
    {
      name: "Salesforce Certified Sales Cloud Consultant",
      japaneseName: "Salesforce 認定 Sales Cloud コンサルタント",
      category: "Consultant",
      vendorSlug: "salesforce",
      vendorName: "Salesforce",
      vendorSortOrder: 10,
    },
    {
      name: "AWS Certified Cloud Practitioner (CLF-C02)",
      japaneseName: "AWS 認定 クラウドプラクティショナー（CLF-C02）",
      category: "Foundational",
      vendorSlug: "aws",
      vendorName: "AWS",
      vendorSortOrder: 20,
    },
  ];
  const search = (query: string) =>
    filterPortalItems(real, { vendor: ALL, category: ALL, query }).map(
      ({ name }) => name,
    );

  it("finds AWS Cloud Practitioner by its Japanese name and variants", () => {
    const aws = ["AWS Certified Cloud Practitioner (CLF-C02)"];
    expect(search("クラウドプラクティショナー")).toEqual(aws);
    expect(search("クラウド プラクティショナー")).toEqual(aws);
    expect(search("ｸﾗｳﾄﾞﾌﾟﾗｸﾃｨｼｮﾅｰ")).toEqual(aws);
    expect(search("くらうどぷらくてぃしょなー")).toEqual(aws);
    expect(search("ＣＬＦ－Ｃ０２")).toEqual(aws);
  });

  it("finds English-only Japanese names by their katakana reading", () => {
    expect(search("アドミニストレーター")).toEqual([
      "Salesforce Certified Administrator",
      "Salesforce Certified Platform Administrator II",
    ]);
    expect(search("アドミニストレータ")).toHaveLength(2);
    expect(search("セールスフォース コンサルタント")).toEqual([
      "Salesforce Certified Sales Cloud Consultant",
    ]);
  });

  it("still matches English queries case-insensitively", () => {
    expect(search("ADMINISTRATOR II")).toEqual([
      "Salesforce Certified Platform Administrator II",
    ]);
    expect(search("consultant")).toHaveLength(1);
  });

  it("normalizes width, kana and separators", () => {
    expect(normalizeSearchText("ｱﾄﾞﾐﾝ・Ｄｅｖ （ほげ）")).toBe(
      "アドミンdevホゲ",
    );
  });
});
