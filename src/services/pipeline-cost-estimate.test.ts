import { describe, expect, it } from "vitest";
import {
  assertApprovedBudget,
  estimateFinalReviewCost,
  estimatePipelineCost,
} from "./pipeline-cost-estimate";

describe("pipeline cost estimate", () => {
  it("estimates a 60-question certification with the approved stage models", () => {
    const estimate = estimatePipelineCost(60, "claude-opus-5-5");
    expect(estimate.generatedQuestionCount).toBe(69);
    expect(estimate.stages.map(({ model }) => model)).toEqual([
      "claude-opus-5-5",
      "claude-sonnet-5-5",
      "claude-opus-5-5",
    ]);
    // 保守的な見積もりで数 USD 規模（2026-11-29 時点の係数で約 4.7 USD）
    expect(estimate.totalUsd).toBeGreaterThan(2);
    expect(estimate.totalUsd).toBeLessThan(6);
  });

  it("is cheaper when generation uses Sonnet", () => {
    expect(estimatePipelineCost(60, "claude-sonnet-5-5").totalUsd).toBeLessThan(
      estimatePipelineCost(60, "claude-opus-5-5").totalUsd,
    );
  });

  it("rejects models without a known price", () => {
    expect(() => estimatePipelineCost(10, "unknown")).toThrow(
      "PRICE_UNKNOWN:unknown",
    );
  });
});

describe("assertApprovedBudget", () => {
  it.each([
    [undefined, "APPROVAL_REQUIRED"],
    [1, "APPROVED_BELOW_ESTIMATE"],
    [9, "APPROVED_ABOVE_CAP"],
  ])("rejects approved=%s", (approvedUsd, code) => {
    expect(() =>
      assertApprovedBudget({ approvedUsd, estimateUsd: 2, capUsd: 4 }),
    ).toThrow(code);
  });

  it("accepts an approval between the estimate and the cap", () => {
    expect(() =>
      assertApprovedBudget({ approvedUsd: 3, estimateUsd: 2, capUsd: 4 }),
    ).not.toThrow();
  });
});

describe("estimateFinalReviewCost", () => {
  it("is calibrated from the AZ-900 batch-01 measurement with a safety margin", () => {
    const estimate = estimateFinalReviewCost(10);
    // 実測 0.115 USD / 10問 × 1.3 ≈ 0.15 USD
    expect(estimate.totalUsd).toBeGreaterThan(0.115);
    expect(estimate.totalUsd).toBeLessThan(0.2);
    expect(estimate.model).toBe("claude-opus-5-5");
  });
});
