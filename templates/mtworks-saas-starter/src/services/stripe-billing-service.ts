import "server-only";
import type Stripe from "stripe";
import { db } from "@/lib/db";
import { getStripeClient } from "@/lib/stripe";

export function hasProAccess(status?: string | null) {
  return status === "active" || status === "trialing";
}

export async function createCheckoutSession(userId: string, email: string) {
  const { client, config } = getStripeClient();
  let customer = await db.billingCustomer.findUnique({ where: { userId } });
  if (!customer) {
    const created = await client.customers.create({
      email,
      metadata: { userId },
    });
    customer = await db.billingCustomer.create({
      data: { userId, stripeCustomerId: created.id },
    });
  }
  return client.checkout.sessions.create({
    customer: customer.stripeCustomerId,
    mode: "subscription",
    line_items: [{ price: config.priceId, quantity: 1 }],
    success_url: config.successUrl,
    cancel_url: config.cancelUrl,
    allow_promotion_codes: true,
  });
}

export async function createPortalSession(userId: string) {
  const { client, config } = getStripeClient();
  const customer = await db.billingCustomer.findUnique({ where: { userId } });
  if (!customer) throw new Error("Billing customer was not found.");
  return client.billingPortal.sessions.create({
    customer: customer.stripeCustomerId,
    return_url: config.portalUrl,
  });
}

export async function syncSubscription(subscription: Stripe.Subscription) {
  const stripeCustomerId =
    typeof subscription.customer === "string"
      ? subscription.customer
      : subscription.customer.id;
  const customer = await db.billingCustomer.findUnique({
    where: { stripeCustomerId },
  });
  if (!customer) return;
  const item = subscription.items.data[0];
  const periodEnd = item?.current_period_end;
  const data = {
    stripePriceId: item?.price.id ?? "",
    stripeCustomerId,
    billingCustomerId: customer.id,
    status: subscription.status.toUpperCase() as never,
    currentPeriodEnd: periodEnd ? new Date(periodEnd * 1000) : null,
    cancelAtPeriodEnd: subscription.cancel_at_period_end,
    canceledAt: subscription.canceled_at
      ? new Date(subscription.canceled_at * 1000)
      : null,
  };
  await db.billingSubscription.upsert({
    where: { stripeSubscriptionId: subscription.id },
    create: {
      userId: customer.userId,
      stripeSubscriptionId: subscription.id,
      ...data,
    },
    update: data,
  });
}
