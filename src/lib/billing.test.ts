import { describe, expect, it } from "vitest";
import {
  BILLING_ENFORCEMENT_ENABLED,
  getAiUsageSummary,
  getMockPlan,
} from "@/lib/billing";

describe("billing mock", () => {
  it("keeps billing enforcement disabled", () => {
    expect(BILLING_ENFORCEMENT_ENABLED).toBe(false);
  });
  it("separates roles and mock plans", () => {
    expect(getMockPlan("USER")).toBe("FREE");
    expect(getMockPlan("ADMIN")).toBe("PRO");
  });
  it("never returns a negative remaining quota", () => {
    expect(getAiUsageSummary("FREE", 8)).toEqual({
      used: 8,
      limit: 3,
      remaining: 0,
    });
  });
});
