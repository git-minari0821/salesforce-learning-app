import { describe, expect, it } from "vitest";
import {
  BILLING_ENFORCEMENT_ENABLED,
  FREE_PLAN_CERTIFICATION_LABEL,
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
    expect(isFreePlanCertification("outsystems-associate-developer-odc")).toBe(
      true,
    );
    expect(isFreePlanCertification("ipa-it-passport")).toBe(true);
    for (const slug of [
      "databricks-certified-data-engineer-associate",
      "cisco-ccna",
      "linuc-level1",
    ])
      expect(isFreePlanCertification(slug)).toBe(true);
    expect(
      isFreePlanCertification("salesforce-certified-platform-developer"),
    ).toBe(false);
  });
  it("advertises every vendor entry certification in the Free plan", () => {
    const text = [FREE_PLAN_CERTIFICATION_LABEL, planFeatures.FREE[0]];
    for (const value of text)
      for (const name of [
        "Administrator",
        "Cloud Practitioner",
        "AZ-900",
        "Cloud Digital Leader",
        "OutSystems Associate Developer",
      ])
        expect(value).toContain(name);
  });
  it("does not advertise the removed AI tutor quota", () => {
    for (const feature of [...planFeatures.FREE, ...planFeatures.PRO])
      expect(feature).not.toMatch(/AI.*質問/);
  });
});
