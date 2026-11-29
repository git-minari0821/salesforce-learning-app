import { describe, expect, it } from "vitest";
import {
  PHASE_D_CERTIFICATION,
  PHASE_D_TARGET,
  phaseDDifficulties,
  phaseDPlan,
} from "./phase-d-config";

const sum = (rows: readonly (readonly [string, number])[]) =>
  rows.reduce((total, [, value]) => total + value, 0);

describe("Phase D CLF-C02 plan", () => {
  it("targets the full 65-question exam size", () => {
    expect(PHASE_D_CERTIFICATION.examQuestionCount).toBe(PHASE_D_TARGET);
    expect(sum(phaseDPlan.categories)).toBe(PHASE_D_TARGET);
    expect(sum(phaseDDifficulties)).toBe(PHASE_D_TARGET);
  });

  it("matches the official domain weights", () => {
    expect(
      PHASE_D_CERTIFICATION.categories.reduce(
        (total, [, , weight]) => total + weight,
        0,
      ),
    ).toBe(100);
    for (const [slug, , weight] of PHASE_D_CERTIFICATION.categories) {
      const target = phaseDPlan.categories.find(([value]) => value === slug);
      expect(target).toBeDefined();
      expect(
        Math.abs(target![1] - (weight / 100) * PHASE_D_TARGET),
      ).toBeLessThan(1);
    }
  });
});
