import { describe, expect, it } from "vitest";
import {
  canTransitionInquiry,
  createReferenceNumber,
} from "@/services/contact-inquiry-core";

describe("contact inquiry rules", () => {
  it("creates a stable non-PII reference number", () => {
    expect(
      createReferenceNumber(new Date("2026-07-29T00:00:00Z"), "a1b2c3d4"),
    ).toBe("INQ-20260729-A1B2C3D4");
  });
  it("allows defined transitions and rejects arbitrary reopening from spam", () => {
    expect(canTransitionInquiry("NEW", "IN_PROGRESS")).toBe(true);
    expect(canTransitionInquiry("SPAM", "IN_PROGRESS")).toBe(false);
  });
});
