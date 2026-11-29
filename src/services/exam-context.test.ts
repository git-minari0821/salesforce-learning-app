import { describe, expect, it } from "vitest";
import { getExamContext } from "./exam-context";

describe("exam context", () => {
  it("keeps the Salesforce prompt wording used through Phase 41", () => {
    const context = getExamContext("salesforce");
    expect(context.generationScope).toBe(
      "the current Salesforce exam scope as of July 2026",
    );
    expect(context.distractorDomain).toBe("Salesforce concepts");
    expect(context.finalReviewPreamble).toContain(
      "critical Salesforce certification question reviewer",
    );
  });

  it("does not mention Salesforce-only rules for AWS", () => {
    const context = getExamContext("aws");
    const text = JSON.stringify(context);
    expect(text).not.toMatch(/Salesforce|Agentforce|Trailhead|Classic/);
    expect(context.generationExclusions).toContain("exact prices");
  });

  it("rejects vendors without a reviewed context", () => {
    expect(() => getExamContext("azure")).toThrow(
      "EXAM_CONTEXT_NOT_SUPPORTED:azure",
    );
  });
});
