import { describe, expect, it } from "vitest";
import { hasProAccess } from "@/services/stripe-billing-service";

describe("plan mapping", () => {
  it("grants Pro only to usable subscriptions", () => {
    expect(hasProAccess("active")).toBe(true);
    expect(hasProAccess("trialing")).toBe(true);
    expect(hasProAccess("canceled")).toBe(false);
  });
});
