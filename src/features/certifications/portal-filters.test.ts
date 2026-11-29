import { describe, expect, it } from "vitest";
import {
  ALL,
  filterPortalItems,
  groupPortalItems,
  listPortalCategories,
  listPortalVendors,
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

  it("falls back to all vendors for unknown query values", () => {
    const vendors = listPortalVendors(items);
    expect(resolveInitialVendor("aws", vendors)).toBe("aws");
    expect(resolveInitialVendor("nope", vendors)).toBe(ALL);
    expect(resolveInitialVendor(undefined, vendors)).toBe(ALL);
  });
});
