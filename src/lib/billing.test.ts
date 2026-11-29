import { describe, expect, it } from "vitest";
import {
  BILLING_ENFORCEMENT_ENABLED,
  getMockPlan,
  isFreePlanCertification,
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
  it("marks one entry certification per vendor as free", () => {
    expect(isFreePlanCertification("salesforce-certified-administrator")).toBe(
      true,
    );
    expect(isFreePlanCertification("aws-certified-cloud-practitioner")).toBe(
      true,
    );
    expect(
      isFreePlanCertification("salesforce-certified-platform-developer"),
    ).toBe(false);
  });
  it("does not advertise the removed AI tutor quota", () => {
    for (const feature of [...planFeatures.FREE, ...planFeatures.PRO])
      expect(feature).not.toMatch(/AI.*質問/);
  });
});
