import { describe, expect, it } from "vitest";
import { ANALYTICS_CONSENT_VERSION, parseAnalyticsConsent } from "./consent";

describe("analytics consent", () => {
  it("parses a current consent", () => {
    expect(
      parseAnalyticsConsent(
        JSON.stringify({
          choice: "analytics",
          version: ANALYTICS_CONSENT_VERSION,
          acceptedAt: "2026-07-30T00:00:00.000Z",
        }),
      )?.choice,
    ).toBe("analytics");
  });

  it("rejects old and malformed consent", () => {
    expect(parseAnalyticsConsent('{"choice":"analytics","version":0}')).toBe(
      null,
    );
    expect(parseAnalyticsConsent("broken")).toBe(null);
  });
});
