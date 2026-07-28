import type Stripe from "stripe";
import type { BillingSubscriptionStatus } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { PRO_PLAN } from "@/lib/billing";
import { getStripeClient } from "@/lib/stripe";
import { getStripeSandboxConfig } from "@/lib/stripe-config";

type BillingDatabase = Pick<
  typeof db,
  "billingCustomer" | "billingSubscription" | "user"
>;

const ACTIVE_LIKE: BillingSubscriptionStatus[] = [
  "ACTIVE",
  "TRIALING",
  "PAST_DUE",
  "UNPAID",
  "PAUSED",
  "INCOMPLETE",
];

export function mapStripeSubscriptionStatus(
  status: Stripe.Subscription.Status,
): BillingSubscriptionStatus {
  const mapped: Record<Stripe.Subscription.Status, BillingSubscriptionStatus> =
    {
      active: "ACTIVE",
      trialing: "TRIALING",
      past_due: "PAST_DUE",
      canceled: "CANCELED",
      unpaid: "UNPAID",
      paused: "PAUSED",
      incomplete: "INCOMPLETE",
      incomplete_expired: "INCOMPLETE_EXPIRED",
    };
  return mapped[status];
}

export function hasActiveProStatus(
  status: BillingSubscriptionStatus | null | undefined,
  includePastDue = false,
) {
  return (
    status === "ACTIVE" ||
    status === "TRIALING" ||
    (includePastDue && status === "PAST_DUE")
  );
}

const dateFromUnix = (value?: number | null) =>
  value ? new Date(value * 1000) : null;

function subscriptionPeriod(subscription: Stripe.Subscription) {
  const item = subscription.items.data[0];
  return {
    start: dateFromUnix(item?.current_period_start),
    end: dateFromUnix(item?.current_period_end),
  };
}

export async function syncStripeSubscription(
  subscription: Stripe.Subscription,
  database: BillingDatabase = db,
) {
  const stripeCustomerId =
    typeof subscription.customer === "string"
      ? subscription.customer
      : subscription.customer.id;
  let customer = await database.billingCustomer.findUnique({
    where: { stripeCustomerId },
  });
  const metadataUserId = subscription.metadata.userId;
  if (!customer && metadataUserId) {
    const user = await database.user.findUnique({
      where: { id: metadataUserId },
      select: { id: true },
    });
    if (user) {
      customer = await database.billingCustomer.upsert({
        where: { userId: user.id },
        update: { stripeCustomerId },
        create: { userId: user.id, stripeCustomerId },
      });
    }
  }
  if (!customer) throw new Error("STRIPE_CUSTOMER_NOT_LINKED");
  const period = subscriptionPeriod(subscription);
  const stripePriceId = subscription.items.data[0]?.price.id;
  if (!stripePriceId) throw new Error("STRIPE_PRICE_NOT_FOUND");
  return database.billingSubscription.upsert({
    where: { stripeSubscriptionId: subscription.id },
    update: {
      stripeCustomerId,
      stripePriceId,
      status: mapStripeSubscriptionStatus(subscription.status),
      currentPeriodStart: period.start,
      currentPeriodEnd: period.end,
      cancelAtPeriodEnd: subscription.cancel_at_period_end,
      canceledAt: dateFromUnix(subscription.canceled_at),
      trialEnd: dateFromUnix(subscription.trial_end),
      lastSyncedAt: new Date(),
    },
    create: {
      userId: customer.userId,
      billingCustomerId: customer.id,
      stripeCustomerId,
      stripeSubscriptionId: subscription.id,
      stripePriceId,
      status: mapStripeSubscriptionStatus(subscription.status),
      currentPeriodStart: period.start,
      currentPeriodEnd: period.end,
      cancelAtPeriodEnd: subscription.cancel_at_period_end,
      canceledAt: dateFromUnix(subscription.canceled_at),
      trialEnd: dateFromUnix(subscription.trial_end),
    },
  });
}

export async function getSubscriptionStatus(userId: string) {
  return db.billingSubscription.findFirst({
    where: { userId },
    orderBy: { lastSyncedAt: "desc" },
  });
}

export async function getUserPlan(userId: string) {
  const subscription = await getSubscriptionStatus(userId);
  return hasActiveProStatus(subscription?.status) ? "PRO" : "FREE";
}

export async function hasActiveProSubscription(userId: string) {
  return (await getUserPlan(userId)) === "PRO";
}

export function isConfiguredSandboxPrice(
  price: Pick<
    Stripe.Price,
    "livemode" | "unit_amount" | "currency" | "recurring"
  >,
) {
  return (
    !price.livemode &&
    price.unit_amount === PRO_PLAN.displayPriceYen &&
    price.currency.toLowerCase() === PRO_PLAN.currency &&
    price.recurring?.interval === PRO_PLAN.interval
  );
}

async function assertConfiguredPrice(stripe: Stripe, priceId: string) {
  const price = await stripe.prices.retrieve(priceId);
  if (!isConfiguredSandboxPrice(price)) {
    throw new Error("STRIPE_PRICE_CONFIGURATION_MISMATCH");
  }
}

async function getOrCreateCustomer(user: {
  id: string;
  email: string | null;
  name: string | null;
}) {
  const stripe = getStripeClient();
  const existing = await db.billingCustomer.findUnique({
    where: { userId: user.id },
  });
  if (existing) return existing;
  const created = await stripe.customers.create(
    {
      email: user.email ?? undefined,
      name: user.name ?? undefined,
      metadata: { userId: user.id },
    },
    {
      idempotencyKey: `customer-${user.id}`,
    },
  );
  if (created.livemode) throw new Error("STRIPE_LIVE_MODE_FORBIDDEN");
  return db.billingCustomer.create({
    data: { userId: user.id, stripeCustomerId: created.id },
  });
}

export async function createCheckoutSession(user: {
  id: string;
  email: string | null;
  name: string | null;
}) {
  const config = getStripeSandboxConfig();
  if (!config) throw new Error("STRIPE_SANDBOX_NOT_CONFIGURED");
  const stripe = getStripeClient();
  await assertConfiguredPrice(stripe, config.priceId);
  const customer = await getOrCreateCustomer(user);
  const remoteSubscriptions = await stripe.subscriptions.list({
    customer: customer.stripeCustomerId,
    status: "all",
    limit: 20,
  });
  for (const subscription of remoteSubscriptions.data) {
    await syncStripeSubscription(subscription);
  }
  const activeRemote = remoteSubscriptions.data.find((subscription) =>
    ACTIVE_LIKE.includes(mapStripeSubscriptionStatus(subscription.status)),
  );
  const activeLocal = await db.billingSubscription.findFirst({
    where: { userId: user.id, status: { in: ACTIVE_LIKE } },
  });
  if (activeRemote || activeLocal) throw new Error("SUBSCRIPTION_EXISTS");
  const session = await stripe.checkout.sessions.create(
    {
      mode: "subscription",
      customer: customer.stripeCustomerId,
      line_items: [{ price: config.priceId, quantity: 1 }],
      success_url: config.checkoutSuccessUrl,
      cancel_url: config.checkoutCancelUrl,
      client_reference_id: user.id,
      metadata: { userId: user.id, plan: "PRO" },
      subscription_data: { metadata: { userId: user.id, plan: "PRO" } },
      allow_promotion_codes: false,
    },
    {
      idempotencyKey: `checkout-${user.id}-${Math.floor(Date.now() / 60_000)}`,
    },
  );
  if (!session.url) throw new Error("STRIPE_CHECKOUT_URL_MISSING");
  return session.url;
}

export async function createCustomerPortalSession(userId: string) {
  const config = getStripeSandboxConfig();
  if (!config) throw new Error("STRIPE_SANDBOX_NOT_CONFIGURED");
  const customer = await db.billingCustomer.findUnique({ where: { userId } });
  if (!customer) throw new Error("STRIPE_CUSTOMER_NOT_FOUND");
  const session = await getStripeClient().billingPortal.sessions.create({
    customer: customer.stripeCustomerId,
    return_url: config.portalReturnUrl,
  });
  return session.url;
}
