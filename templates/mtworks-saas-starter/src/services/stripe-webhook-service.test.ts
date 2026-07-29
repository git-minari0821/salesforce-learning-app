import { describe, expect, it } from "vitest";
import { isSubscriptionEvent } from "@/services/stripe-webhook-service";

describe("webhook routing", () => {
  it("selects subscription events", () => {
    expect(isSubscriptionEvent("customer.subscription.updated")).toBe(true);
    expect(isSubscriptionEvent("payment_intent.created")).toBe(false);
  });
});
