import { describe, expect, it } from "vitest";
import {
  PHASE40_MINIMUM_TARGET,
  phase40Plans,
} from "@/services/phase40-config";

describe("Phase40 Marketing certification plans", () => {
  it("keeps the requested priority order", () => {
    expect(phase40Plans.map(({ slug }) => slug)).toEqual([
      "salesforce-certified-marketing-cloud-administrator",
      "salesforce-certified-marketing-cloud-email-specialist",
      "salesforce-certified-marketing-cloud-developer",
    ]);
  });

  it.each(phase40Plans)("$slug allocates the 60-question minimum", (plan) => {
    expect(plan.categories.reduce((sum, [, count]) => sum + count, 0)).toBe(
      PHASE40_MINIMUM_TARGET,
    );
  });
});
