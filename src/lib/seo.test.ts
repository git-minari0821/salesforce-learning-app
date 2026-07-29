import { describe, expect, it } from "vitest";
import {
  absoluteUrl,
  breadcrumbJsonLd,
  createPublicMetadata,
  safeJsonLd,
} from "./seo";

describe("seo helpers", () => {
  it("creates canonical metadata", () => {
    const metadata = createPublicMetadata({
      title: "料金プラン",
      description: "説明",
      path: "/pricing",
    });
    expect(metadata.alternates).toEqual({
      canonical: absoluteUrl("/pricing"),
    });
    expect(metadata.robots).toMatchObject({ index: true, follow: true });
  });

  it("escapes JSON-LD markup", () => {
    expect(safeJsonLd({ value: "</script>" })).not.toContain("</script>");
  });

  it("creates ordered breadcrumbs", () => {
    const value = breadcrumbJsonLd([
      { name: "ホーム", path: "/" },
      { name: "資格", path: "/certifications" },
    ]);
    expect(value.itemListElement).toHaveLength(2);
    expect(value.itemListElement[1]?.position).toBe(2);
  });
});
