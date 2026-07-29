import { describe, expect, it } from "vitest";
import { assertAiConfigured } from "@/services/ai-service";

describe("AI configuration", () => {
  it("fails without server credentials", () => {
    expect(() => assertAiConfigured()).toThrow(
      "AI integration is not configured.",
    );
  });
});
