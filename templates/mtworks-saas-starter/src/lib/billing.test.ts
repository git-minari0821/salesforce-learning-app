import { describe, expect, it } from "vitest";
import { BILLING_ENFORCEMENT_ENABLED, planForStatus } from "@/lib/billing";

describe("billing plan", () => {
  it("keeps enforcement disabled in the starter", () => {
    expect(BILLING_ENFORCEMENT_ENABLED).toBe(false);
  });

  it("maps active-like subscriptions to Pro", () => {
    expect(planForStatus("ACTIVE")).toBe("PRO");
    expect(planForStatus("TRIALING")).toBe("PRO");
    expect(planForStatus("CANCELED")).toBe("FREE");
  });
});
