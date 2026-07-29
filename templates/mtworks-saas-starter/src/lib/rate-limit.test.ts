import { beforeEach, describe, expect, it } from "vitest";
import { checkRateLimit, resetRateLimitsForTests } from "@/lib/rate-limit";

describe("rate limit", () => {
  beforeEach(resetRateLimitsForTests);

  it("rejects calls over the limit and resets after the window", () => {
    expect(
      checkRateLimit("user", { limit: 1, windowMs: 1000 }, 0).allowed,
    ).toBe(true);
    expect(
      checkRateLimit("user", { limit: 1, windowMs: 1000 }, 500).allowed,
    ).toBe(false);
    expect(
      checkRateLimit("user", { limit: 1, windowMs: 1000 }, 1000).allowed,
    ).toBe(true);
  });
});
