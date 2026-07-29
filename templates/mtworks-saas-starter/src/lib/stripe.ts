import "server-only";
import Stripe from "stripe";
import { getStripeConfig } from "@/lib/stripe-config";

export function getStripeClient() {
  const config = getStripeConfig();
  if (!config) throw new Error("Stripe Sandbox is not configured.");
  return { client: new Stripe(config.secretKey), config };
}
