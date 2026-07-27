import { describe, expect, it } from "vitest";

import { phase37Plans, phase37Roadmap } from "@/services/phase37-config";

describe("Phase37 credential plans", () => {
  it.each(phase37Plans)("$slug allocates exactly 120 questions", (plan) => {
    expect(plan.categories.reduce((sum, [, count]) => sum + count, 0)).toBe(
      120,
    );
  });

  it("keeps the requested execution priority", () => {
    expect(phase37Roadmap.slice(0, 2)).toEqual(
      phase37Plans.map(({ slug }) => slug),
    );
    expect(new Set(phase37Roadmap).size).toBe(10);
  });
});
