import { describe, expect, it } from "vitest";
import { safeCallbackUrl } from "./safe-callback-url";

describe("safeCallbackUrl", () => {
  it("keeps an internal mock-exam callback with its certification", () => {
    expect(safeCallbackUrl("/mock-exams?certificationId=cert-1")).toBe(
      "/mock-exams?certificationId=cert-1",
    );
  });

  it.each([
    "https://example.com/mock-exams",
    "//example.com/mock-exams",
    "/\\example.com",
    "javascript:alert(1)",
  ])("rejects an external or unsafe callback: %s", (value) => {
    expect(safeCallbackUrl(value)).toBe("/dashboard");
  });
});
