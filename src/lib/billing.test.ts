import { describe, expect, it } from "vitest";
import {
  BILLING_ENFORCEMENT_ENABLED,
  getMockPlan,
  planFeatures,
} from "@/lib/billing";

describe("billing mock", () => {
  it("keeps billing enforcement disabled", () => {
    expect(BILLING_ENFORCEMENT_ENABLED).toBe(false);
  });
  it("separates roles and mock plans", () => {
    expect(getMockPlan("USER")).toBe("FREE");
    expect(getMockPlan("ADMIN")).toBe("PRO");
  });
  it("does not advertise the removed AI tutor quota", () => {
    for (const feature of [...planFeatures.FREE, ...planFeatures.PRO])
      expect(feature).not.toMatch(/AI.*質問/);
  });
});
