import { z } from "zod";
import { getServerEnv } from "@/lib/env";

const schema = z.object({
  secretKey: z.string().startsWith("sk_test_"),
  webhookSecret: z.string().startsWith("whsec_"),
  priceId: z.string().startsWith("price_"),
  successUrl: z.string().url(),
  cancelUrl: z.string().url(),
  portalUrl: z.string().url(),
});

export function getStripeConfig() {
  const env = getServerEnv();
  const result = schema.safeParse({
    secretKey: env.STRIPE_SECRET_KEY,
    webhookSecret: env.STRIPE_WEBHOOK_SECRET,
    priceId: env.STRIPE_PRO_MONTHLY_PRICE_ID,
    successUrl: env.STRIPE_CHECKOUT_SUCCESS_URL,
    cancelUrl: env.STRIPE_CHECKOUT_CANCEL_URL,
    portalUrl: env.STRIPE_CUSTOMER_PORTAL_RETURN_URL,
  });
  return result.success ? result.data : null;
}
