import { describe, expect, it } from "vitest";
import { phase39Plans } from "@/services/phase39-config";

describe("Phase39 architect plans", () => {
  it("targets only four architect credentials", () => {
    expect(phase39Plans).toHaveLength(4);
  });

  it.each(phase39Plans)("$slug allocates an approved fallback tier", (plan) => {
    expect([60, 80, 100, 120]).toContain(
      plan.categories.reduce((sum, [, count]) => sum + count, 0),
    );
  });
});
