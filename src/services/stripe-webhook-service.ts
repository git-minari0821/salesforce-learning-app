import type Stripe from "stripe";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { getStripeClient } from "@/lib/stripe";
import { syncStripeSubscription } from "@/services/stripe-billing-service";

const supportedEvents = new Set([
  "checkout.session.completed",
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "invoice.paid",
  "invoice.payment_failed",
]);

function objectId(value: string | { id: string } | null | undefined) {
  if (!value) return null;
  return typeof value === "string" ? value : value.id;
}

async function retrieveAndSyncSubscription(subscriptionId: string) {
  const subscription =
    await getStripeClient().subscriptions.retrieve(subscriptionId);
  if (subscription.livemode) throw new Error("STRIPE_LIVE_MODE_FORBIDDEN");
  return subscription;
}

type PreparedStripeEvent =
  | {
      type: "checkout";
      session: Stripe.Checkout.Session;
      subscription: Stripe.Subscription | null;
    }
  | {
      type: "subscription";
      subscription: Stripe.Subscription;
      paidAt: Date | null;
    };

async function prepareEvent(
  event: Stripe.Event,
): Promise<PreparedStripeEvent | null> {
  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object;
      const subscriptionId = objectId(session.subscription);
      return {
        type: "checkout",
        session,
        subscription: subscriptionId
          ? await retrieveAndSyncSubscription(subscriptionId)
          : null,
      };
    }
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
      return {
        type: "subscription",
        subscription: await retrieveAndSyncSubscription(event.data.object.id),
        paidAt: null,
      };
    case "invoice.paid":
    case "invoice.payment_failed": {
      const subscriptionId = invoiceSubscriptionId(event.data.object);
      if (!subscriptionId) return null;
      return {
        type: "subscription",
        subscription: await retrieveAndSyncSubscription(subscriptionId),
        paidAt: event.type === "invoice.paid" ? new Date() : null,
      };
    }
    default:
      return null;
  }
}

async function processCheckoutSession(
  session: Stripe.Checkout.Session,
  subscription: Stripe.Subscription | null,
  transaction: Prisma.TransactionClient,
) {
  if (session.livemode) throw new Error("STRIPE_LIVE_MODE_FORBIDDEN");
  const userId = session.client_reference_id ?? session.metadata?.userId;
  const customerId = objectId(session.customer);
  if (!userId || !customerId) throw new Error("CHECKOUT_LINKAGE_MISSING");
  const user = await transaction.user.findUnique({
    where: { id: userId },
    select: { id: true },
  });
  if (!user) throw new Error("CHECKOUT_USER_NOT_FOUND");
  await transaction.billingCustomer.upsert({
    where: { userId },
    update: { stripeCustomerId: customerId },
    create: { userId, stripeCustomerId: customerId },
  });
  if (subscription) await syncStripeSubscription(subscription, transaction);
}

function invoiceSubscriptionId(invoice: Stripe.Invoice) {
  const legacy = invoice as Stripe.Invoice & {
    subscription?: string | Stripe.Subscription | null;
    parent?: {
      subscription_details?: {
        subscription?: string | Stripe.Subscription | null;
      } | null;
    } | null;
  };
  return (
    objectId(legacy.subscription) ??
    objectId(legacy.parent?.subscription_details?.subscription)
  );
}

async function processPreparedEvent(
  prepared: PreparedStripeEvent | null,
  transaction: Prisma.TransactionClient,
) {
  if (!prepared) return;
  if (prepared.type === "checkout") {
    await processCheckoutSession(
      prepared.session,
      prepared.subscription,
      transaction,
    );
    return;
  }
  const subscription = await syncStripeSubscription(
    prepared.subscription,
    transaction,
  );
  if (prepared.paidAt) {
    await transaction.billingSubscription.update({
      where: { id: subscription.id },
      data: { lastPaidAt: prepared.paidAt },
    });
  }
}

export async function handleStripeWebhookEvent(event: Stripe.Event) {
  const supported = supportedEvents.has(event.type);
  try {
    await db.stripeWebhookEvent.create({
      data: {
        stripeEventId: event.id,
        eventType: event.type,
        processingStatus: supported ? "PROCESSING" : "IGNORED",
        processedAt: supported ? null : new Date(),
      },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const existing = await db.stripeWebhookEvent.findUnique({
        where: { stripeEventId: event.id },
      });
      if (
        existing?.processingStatus === "PROCESSED" ||
        existing?.processingStatus === "IGNORED" ||
        existing?.processingStatus === "PROCESSING"
      )
        return { duplicate: true };
      await db.stripeWebhookEvent.update({
        where: { stripeEventId: event.id },
        data: { processingStatus: "PROCESSING", errorMessage: null },
      });
    } else {
      throw error;
    }
  }
  if (!supported) return { duplicate: false };
  try {
    const prepared = await prepareEvent(event);
    await db.$transaction(async (transaction) => {
      await processPreparedEvent(prepared, transaction);
      await transaction.stripeWebhookEvent.update({
        where: { stripeEventId: event.id },
        data: { processingStatus: "PROCESSED", processedAt: new Date() },
      });
    });
    return { duplicate: false };
  } catch {
    await db.stripeWebhookEvent.update({
      where: { stripeEventId: event.id },
      data: {
        processingStatus: "FAILED",
        errorMessage: "Webhook processing failed",
      },
    });
    throw new Error("STRIPE_WEBHOOK_PROCESSING_FAILED");
  }
}
