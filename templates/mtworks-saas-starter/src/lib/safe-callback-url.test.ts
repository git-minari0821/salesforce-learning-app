import { describe, expect, it } from "vitest";
import { safeCallbackUrl } from "@/lib/safe-callback-url";

describe("safeCallbackUrl", () => {
  it("accepts local paths", () => {
    expect(safeCallbackUrl("/account?from=login")).toBe("/account?from=login");
  });

  it.each([
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "javascript:alert(1)",
  ])("rejects unsafe callback %s", (value) => {
    expect(safeCallbackUrl(value)).toBe("/dashboard");
  });
});
