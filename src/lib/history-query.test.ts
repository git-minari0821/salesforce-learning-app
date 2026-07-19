import { describe, expect, it } from "vitest";
import { buildHistoryPageHref } from "@/lib/history-query";

describe("history pagination", () => {
  it("keeps every filter when changing pages", () => {
    const url = buildHistoryPageHref(
      {
        period: "90",
        certificationId: "cert-1",
        categoryId: "cat-1",
        result: "incorrect",
      },
      3,
    );
    const params = new URL(url, "http://localhost").searchParams;
    expect(Object.fromEntries(params)).toEqual({
      period: "90",
      result: "incorrect",
      page: "3",
      certificationId: "cert-1",
      categoryId: "cat-1",
    });
  });
});
