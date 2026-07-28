import Stripe from "stripe";
import { getStripeSandboxConfig } from "@/lib/stripe-config";

let client: Stripe | undefined;

export function getStripeClient() {
  const config = getStripeSandboxConfig();
  if (!config) throw new Error("STRIPE_SANDBOX_NOT_CONFIGURED");
  client ??= new Stripe(config.secretKey, {
    apiVersion: "2026-06-24.dahlia",
    typescript: true,
    timeout: 20_000,
    maxNetworkRetries: 2,
  });
  return client;
}
