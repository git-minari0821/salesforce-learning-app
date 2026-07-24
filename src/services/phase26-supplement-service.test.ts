import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ db: {} }));

import {
  PHASE26_GENERATION_PREFIX,
  PHASE26_REVIEW_VERSION,
} from "@/services/phase26-supplement-service";

describe("Phase26 configuration", () => {
  it("uses independent generation and review versions", () => {
    expect(PHASE26_GENERATION_PREFIX).not.toBe(PHASE26_REVIEW_VERSION);
    expect(PHASE26_GENERATION_PREFIX).toContain("phase26");
    expect(PHASE26_REVIEW_VERSION).toContain("phase26");
  });
});
