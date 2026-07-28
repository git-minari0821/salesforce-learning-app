import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ db: {} }));
vi.mock("@/lib/stripe", () => ({ getStripeClient: vi.fn() }));

import {
  hasActiveProStatus,
  getStripeSubscriptionSyncFields,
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

  it("keeps an active period-end cancellation active and syncs its dates", () => {
    const fields = getStripeSubscriptionSyncFields({
      customer: "cus_test",
      status: "active",
      cancel_at_period_end: true,
      canceled_at: 1_785_233_999,
      trial_end: null,
      items: {
        data: [
          {
            current_period_start: 1_785_000_000,
            current_period_end: 1_787_900_000,
            price: { id: "price_test" },
          },
        ],
      },
    } as never);

    expect(fields.status).toBe("ACTIVE");
    expect(fields.cancelAtPeriodEnd).toBe(true);
    expect(fields.currentPeriodEnd).toEqual(new Date(1_787_900_000_000));
    expect(fields.canceledAt).toEqual(new Date(1_785_233_999_000));
  });

  it("syncs cancellation withdrawal back to false", () => {
    const fields = getStripeSubscriptionSyncFields({
      customer: "cus_test",
      status: "active",
      cancel_at_period_end: false,
      canceled_at: null,
      trial_end: null,
      items: {
        data: [
          {
            current_period_start: 1_785_000_000,
            current_period_end: 1_787_900_000,
            price: { id: "price_test" },
          },
        ],
      },
    } as never);

    expect(fields.status).toBe("ACTIVE");
    expect(fields.cancelAtPeriodEnd).toBe(false);
  });
});
