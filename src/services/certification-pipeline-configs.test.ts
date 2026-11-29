import { describe, expect, it } from "vitest";
import {
  CERTIFICATION_PIPELINE_CONFIGS,
  getCertificationPipelineConfig,
} from "./certification-pipeline-configs";
import { getExamContext } from "./exam-context";

const sum = (rows: readonly (readonly [string, number])[]) =>
  rows.reduce((total, [, value]) => total + value, 0);

describe.each(
  CERTIFICATION_PIPELINE_CONFIGS.map((config) => [
    config.certification.slug,
    config,
  ]),
)("pipeline config %s", (_slug, config) => {
  it("hits the publish target and keeps the mock exam within it", () => {
    expect(config.target).toBeGreaterThanOrEqual(60);
    expect(config.target).toBeLessThanOrEqual(120);
    expect(sum(config.categoryTargets)).toBe(config.target);
    expect(sum(config.difficulties)).toBe(config.target);
    expect(config.certification.examQuestionCount).toBeLessThanOrEqual(
      config.target,
    );
  });

  it("allocates categories in line with the official weights", () => {
    const weights = config.certification.categories;
    expect(weights.reduce((total, [, , weight]) => total + weight, 0)).toBe(
      100,
    );
    expect(config.categoryTargets.map(([slug]) => slug)).toEqual(
      weights.map(([slug]) => slug),
    );
    for (const [slug, , weight] of weights) {
      const target = config.categoryTargets.find(([value]) => value === slug)!;
      expect(Math.abs(target[1] - (weight / 100) * config.target)).toBeLessThan(
        1,
      );
    }
  });

  it("has a reviewed prompt context for its vendor", () => {
    expect(() => getExamContext(config.vendor.slug)).not.toThrow();
  });
});

describe("getCertificationPipelineConfig", () => {
  it("rejects unknown slugs", () => {
    expect(() => getCertificationPipelineConfig("nope")).toThrow(
      "PIPELINE_CONFIG_NOT_FOUND:nope",
    );
  });

  it("keeps AZ-900 domain shares inside Microsoft's published ranges", () => {
    const config = getCertificationPipelineConfig(
      "microsoft-azure-fundamentals",
    );
    const share = (slug: string) =>
      (config.categoryTargets.find(([value]) => value === slug)![1] /
        config.target) *
      100;
    expect(share("cloud-concepts")).toBeGreaterThanOrEqual(25);
    expect(share("cloud-concepts")).toBeLessThanOrEqual(30);
    expect(share("azure-architecture-services")).toBeGreaterThanOrEqual(35);
    expect(share("azure-architecture-services")).toBeLessThanOrEqual(40);
    expect(share("azure-management-governance")).toBeGreaterThanOrEqual(30);
    expect(share("azure-management-governance")).toBeLessThanOrEqual(35);
  });
});
