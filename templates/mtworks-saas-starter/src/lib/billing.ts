import type { BillingSubscriptionStatus } from "@/generated/prisma/enums";
import { getServerEnv } from "@/lib/env";

export type UserPlan = "FREE" | "PRO";
export const BILLING_ENFORCEMENT_ENABLED = false;

export function getPlanConfig(source: NodeJS.ProcessEnv = process.env) {
  const env = getServerEnv(source);
  return {
    name: env.PRO_PLAN_NAME,
    displayPriceJpy: env.PRO_PLAN_DISPLAY_PRICE_JPY,
    currency: "jpy",
    interval: "month",
  } as const;
}

export function hasActiveProStatus(
  status: BillingSubscriptionStatus | null | undefined,
) {
  return status === "ACTIVE" || status === "TRIALING";
}

export function planForStatus(
  status: BillingSubscriptionStatus | null | undefined,
): UserPlan {
  return hasActiveProStatus(status) ? "PRO" : "FREE";
}
