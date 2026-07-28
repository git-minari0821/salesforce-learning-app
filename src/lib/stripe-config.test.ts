import { describe, expect, it } from "vitest";
import {
  getMissingStripeEnvironmentNames,
  getStripeSandboxConfig,
} from "@/lib/stripe-config";

const valid = {
  STRIPE_SECRET_KEY: "sk_test_example",
  STRIPE_WEBHOOK_SECRET: "whsec_example",
  STRIPE_PRO_MONTHLY_PRICE_ID: "price_example",
  STRIPE_CHECKOUT_SUCCESS_URL: "http://localhost:3000/account?checkout=success",
  STRIPE_CHECKOUT_CANCEL_URL: "http://localhost:3000/pricing?checkout=cancel",
  STRIPE_CUSTOMER_PORTAL_RETURN_URL: "http://localhost:3000/account",
  BILLING_ENFORCEMENT_ENABLED: "false",
};

describe("Stripe sandbox config", () => {
  it("accepts test mode configuration without exposing it to client config", () => {
    expect(getStripeSandboxConfig(valid)).toMatchObject({
      priceId: "price_example",
      displayPriceYen: 980,
    });
  });

  it("rejects live keys and billing enforcement", () => {
    expect(
      getStripeSandboxConfig({
        ...valid,
        STRIPE_SECRET_KEY: "sk_live_forbidden",
      }),
    ).toBeNull();
    expect(
      getStripeSandboxConfig({
        ...valid,
        BILLING_ENFORCEMENT_ENABLED: "true",
      }),
    ).toBeNull();
  });

  it("reports missing names without values", () => {
    const names = getMissingStripeEnvironmentNames({});
    expect(names).toContain("STRIPE_SECRET_KEY");
    expect(names).toContain("STRIPE_WEBHOOK_SECRET");
  });
});
