import { describe, expect, it, vi } from "vitest";
import { sanitizeAnalyticsParameters, trackEvent } from "./events";

describe("analytics events", () => {
  it("only retains anonymous allow-listed parameters", () => {
    expect(
      sanitizeAnalyticsParameters({
        certification_slug: "administrator",
        email: "person@example.com",
        question_text: "secret",
        question_count: 10,
      }),
    ).toEqual({
      certification_slug: "administrator",
      question_count: 10,
    });
  });

  it("is a safe no-op without gtag", () => {
    delete window.gtag;
    expect(() => trackEvent("view_pricing")).not.toThrow();
  });

  it("sends a supported event", () => {
    window.gtag = vi.fn();
    trackEvent("start_practice", { practice_mode: "UNANSWERED" });
    expect(window.gtag).toHaveBeenCalledWith("event", "start_practice", {
      practice_mode: "UNANSWERED",
    });
  });
});
