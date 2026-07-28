import { describe, expect, it } from "vitest";
import { phase41Plans } from "@/services/phase41-config";

describe("phase41 certification plans", () => {
  it("uses only the two Phase41 credentials", () => {
    expect(phase41Plans.map(({ slug }) => slug)).toEqual([
      "salesforce-certified-crm-analytics-consultant",
      "salesforce-certified-strategy-designer",
    ]);
  });

  it.each(phase41Plans)("$slug allocates exactly 60 questions", (plan) => {
    expect(plan.categories.reduce((sum, [, count]) => sum + count, 0)).toBe(60);
    expect(plan.categories.every(([, count]) => count > 0)).toBe(true);
  });

  it("uses the largest-remainder allocation for CRM Analytics", () => {
    expect(phase41Plans[0].categories.map(([, count]) => count)).toEqual([
      10, 14, 10, 8, 11, 7,
    ]);
  });

  it("uses the largest-remainder allocation for Strategy Designer", () => {
    expect(phase41Plans[1].categories.map(([, count]) => count)).toEqual([
      19, 14, 16, 11,
    ]);
  });
});
