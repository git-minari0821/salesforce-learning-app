import { beforeEach, describe, expect, it } from "vitest";
import {
  checkGenerationRateLimit,
  resetGenerationRateLimit,
  checkTutorRateLimit,
  resetTutorRateLimit,
} from "@/lib/rate-limit";

describe("AI generation rate limit", () => {
  beforeEach(resetGenerationRateLimit);
  it("allows five requests per ten minutes", () => {
    for (let index = 0; index < 5; index++)
      expect(checkGenerationRateLimit("admin", index).allowed).toBe(true);
    expect(checkGenerationRateLimit("admin", 5).allowed).toBe(false);
    expect(checkGenerationRateLimit("other", 5).allowed).toBe(true);
  });
  it("allows requests after the window expires", () => {
    for (let index = 0; index < 5; index++)
      checkGenerationRateLimit("admin", index);
    expect(checkGenerationRateLimit("admin", 600_001).allowed).toBe(true);
  });
});

describe("AI tutor rate limit", () => {
  beforeEach(resetTutorRateLimit);
  it("allows ten requests per user per ten minutes", () => {
    for (let index = 0; index < 10; index++)
      expect(checkTutorRateLimit("user", index).allowed).toBe(true);
    expect(checkTutorRateLimit("user", 10).allowed).toBe(false);
    expect(checkTutorRateLimit("other", 10).allowed).toBe(true);
  });
});
