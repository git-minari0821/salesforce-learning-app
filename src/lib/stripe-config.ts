import { z } from "zod";
import { PRO_PLAN } from "@/lib/billing";

const stripeConfigSchema = z.object({
  STRIPE_SECRET_KEY: z.string().startsWith("sk_test_"),
  STRIPE_WEBHOOK_SECRET: z.string().startsWith("whsec_"),
  STRIPE_PRO_MONTHLY_PRICE_ID: z.string().startsWith("price_"),
  STRIPE_CHECKOUT_SUCCESS_URL: z.url(),
  STRIPE_CHECKOUT_CANCEL_URL: z.url(),
  STRIPE_CUSTOMER_PORTAL_RETURN_URL: z.url(),
  BILLING_ENFORCEMENT_ENABLED: z.literal("false"),
});

export type StripeSandboxConfig = {
  secretKey: string;
  webhookSecret: string;
  priceId: string;
  checkoutSuccessUrl: string;
  checkoutCancelUrl: string;
  portalReturnUrl: string;
  displayPriceYen: number;
};

export function getStripeSandboxConfig(
  env: Record<string, string | undefined> = process.env,
): StripeSandboxConfig | null {
  const parsed = stripeConfigSchema.safeParse(env);
  if (!parsed.success) return null;
  return {
    secretKey: parsed.data.STRIPE_SECRET_KEY,
    webhookSecret: parsed.data.STRIPE_WEBHOOK_SECRET,
    priceId: parsed.data.STRIPE_PRO_MONTHLY_PRICE_ID,
    checkoutSuccessUrl: parsed.data.STRIPE_CHECKOUT_SUCCESS_URL,
    checkoutCancelUrl: parsed.data.STRIPE_CHECKOUT_CANCEL_URL,
    portalReturnUrl: parsed.data.STRIPE_CUSTOMER_PORTAL_RETURN_URL,
    displayPriceYen: PRO_PLAN.displayPriceYen,
  };
}

export function getMissingStripeEnvironmentNames(
  env: Record<string, string | undefined> = process.env,
) {
  return [
    "STRIPE_SECRET_KEY",
    "STRIPE_WEBHOOK_SECRET",
    "STRIPE_PRO_MONTHLY_PRICE_ID",
    "STRIPE_CHECKOUT_SUCCESS_URL",
    "STRIPE_CHECKOUT_CANCEL_URL",
    "STRIPE_CUSTOMER_PORTAL_RETURN_URL",
    "BILLING_ENFORCEMENT_ENABLED",
  ].filter((name) => !env[name]);
}
