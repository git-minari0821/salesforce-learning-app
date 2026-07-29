import { describe, expect, it } from "vitest";
import { z } from "zod";

describe("Stripe Sandbox key contract", () => {
  it("rejects live keys", () => {
    const key = z.string().startsWith("sk_test_");
    expect(key.safeParse(["sk", "live", "example"].join("_")).success).toBe(
      false,
    );
    expect(key.safeParse("sk_test_example").success).toBe(true);
  });
});
