import { describe, expect, it } from "vitest";

import { phase36Plans } from "@/services/phase36-config";

describe("Phase36 Consultant allocations", () => {
  it.each(phase36Plans)("$slug allocates exactly 120 questions", (plan) => {
    expect(plan.categories.reduce((sum, [, count]) => sum + count, 0)).toBe(
      120,
    );
    expect(plan.categories.every(([, count]) => count > 0)).toBe(true);
  });

  it("uses the largest-remainder Sales Cloud allocation", () => {
    expect(phase36Plans[0].categories.map(([, count]) => count)).toEqual([
      24, 30, 29, 22, 15,
    ]);
  });

  it("uses the largest-remainder Field Service allocation", () => {
    expect(phase36Plans[3].categories.map(([, count]) => count)).toEqual([
      19, 28, 34, 12, 9, 6, 6, 6,
    ]);
  });
});
