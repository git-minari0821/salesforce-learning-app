import { afterEach, describe, expect, it } from "vitest";
import { getAnalyticsConfig, isProductionAnalyticsEnvironment } from "./config";

const originalEnv = { ...process.env };

afterEach(() => {
  process.env = { ...originalEnv };
});

describe("analytics config", () => {
  it("is disabled when IDs are missing", () => {
    delete process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
    delete process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID;
    expect(getAnalyticsConfig().gaMeasurementId).toBeUndefined();
    expect(getAnalyticsConfig().clarityProjectId).toBeUndefined();
  });

  it("only enables the configured production origin", () => {
    process.env.NEXT_PUBLIC_ANALYTICS_ENABLED = "true";
    process.env.NEXT_PUBLIC_ANALYTICS_ENVIRONMENT = "production";
    process.env.NEXT_PUBLIC_APP_URL = "https://example.com";
    expect(isProductionAnalyticsEnvironment("https://example.com")).toBe(true);
    expect(
      isProductionAnalyticsEnvironment("https://preview.example.com"),
    ).toBe(false);
    expect(isProductionAnalyticsEnvironment("http://localhost:3000")).toBe(
      false,
    );
  });
});
