import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ db: {} }));

import { phase23Plans } from "@/services/phase23-service";

describe("Phase23 certification plans", () => {
  it("targets 120 questions for all three certifications", () => {
    expect(phase23Plans).toHaveLength(3);
    for (const plan of phase23Plans) {
      expect(plan.publishTarget).toBe(120);
      expect(
        plan.categoryTargets.reduce((sum, [, count]) => sum + count, 0),
      ).toBe(120);
    }
  });

  it("keeps the certification order explicit", () => {
    expect(phase23Plans.map(({ slug }) => slug)).toEqual([
      "salesforce-certified-administrator",
      "salesforce-certified-platform-app-builder",
      "salesforce-certified-platform-developer-i",
    ]);
  });
});
