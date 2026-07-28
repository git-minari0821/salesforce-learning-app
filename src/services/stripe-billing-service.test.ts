import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ db: {} }));
vi.mock("@/lib/stripe", () => ({ getStripeClient: vi.fn() }));

import {
  hasActiveProStatus,
  isConfiguredSandboxPrice,
  mapStripeSubscriptionStatus,
} from "@/services/stripe-billing-service";

describe("Stripe subscription status", () => {
  it.each([
    ["active", "ACTIVE"],
    ["trialing", "TRIALING"],
    ["past_due", "PAST_DUE"],
    ["canceled", "CANCELED"],
    ["unpaid", "UNPAID"],
    ["paused", "PAUSED"],
    ["incomplete", "INCOMPLETE"],
    ["incomplete_expired", "INCOMPLETE_EXPIRED"],
  ] as const)("maps %s to %s", (stripeStatus, appStatus) => {
    expect(mapStripeSubscriptionStatus(stripeStatus)).toBe(appStatus);
  });

  it("only grants Pro for active/trialing by default", () => {
    expect(hasActiveProStatus("ACTIVE")).toBe(true);
    expect(hasActiveProStatus("TRIALING")).toBe(true);
    expect(hasActiveProStatus("PAST_DUE")).toBe(false);
    expect(hasActiveProStatus("PAST_DUE", true)).toBe(true);
    expect(hasActiveProStatus("CANCELED")).toBe(false);
  });

  it("rejects live mode or a mismatched amount", () => {
    const price = {
      livemode: false,
      unit_amount: 980,
      currency: "jpy",
      recurring: { interval: "month" },
    };
    expect(isConfiguredSandboxPrice(price as never)).toBe(true);
    expect(
      isConfiguredSandboxPrice({ ...price, unit_amount: 1_980 } as never),
    ).toBe(false);
    expect(
      isConfiguredSandboxPrice({ ...price, livemode: true } as never),
    ).toBe(false);
  });
});
