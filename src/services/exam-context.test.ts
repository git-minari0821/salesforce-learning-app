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

  it("does not mention Salesforce or AWS rules for Azure", () => {
    const text = JSON.stringify(getExamContext("azure"));
    expect(text).not.toMatch(/Salesforce|Agentforce|Trailhead|AWS/);
    expect(text).toContain("Microsoft Entra ID");
  });

  it("targets ODC rather than OutSystems 11 for OutSystems", () => {
    const text = JSON.stringify(getExamContext("outsystems"));
    expect(text).not.toMatch(/Salesforce|Agentforce|Trailhead|AWS|Azure/);
    expect(text).toContain("OutSystems Developer Cloud");
    expect(text).toContain("O11-only");
  });

  it("targets the current syllabus for the domestic IPA and JDLA exams", () => {
    for (const vendor of ["ipa", "jdla"]) {
      const text = JSON.stringify(getExamContext(vendor));
      expect(text).not.toMatch(/Salesforce|Agentforce|Trailhead|AWS|Azure/);
      expect(text).toContain("syllabus");
      expect(text).toContain("past exam questions");
    }
  });

  it("has reviewed contexts for Databricks, Cisco and LPI-Japan", () => {
    for (const vendor of ["databricks", "cisco", "lpi-japan"]) {
      const text = JSON.stringify(getExamContext(vendor));
      expect(text).not.toMatch(/Salesforce|Agentforce|Trailhead|Azure/);
      expect(text).toContain("current exam guide");
    }
    expect(JSON.stringify(getExamContext("cisco"))).toContain("v2.0");
  });

  it("rejects vendors without a reviewed context", () => {
    expect(() => getExamContext("oracle")).toThrow(
      "EXAM_CONTEXT_NOT_SUPPORTED:oracle",
    );
  });
});
