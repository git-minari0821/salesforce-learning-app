import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ db: {} }));

import {
  PHASE26_5_GENERATION_PREFIX,
  PHASE26_5_REVIEW_VERSION,
} from "@/services/phase26-5-supplement-service";

describe("Phase26.5 configuration", () => {
  it("separates generation and final review records", () => {
    expect(PHASE26_5_GENERATION_PREFIX).toContain("phase26-5");
    expect(PHASE26_5_REVIEW_VERSION).toContain("phase26-5");
    expect(PHASE26_5_GENERATION_PREFIX).not.toBe(PHASE26_5_REVIEW_VERSION);
  });
});
