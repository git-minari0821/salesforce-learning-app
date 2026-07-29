import "server-only";
import type Stripe from "stripe";
import { db } from "@/lib/db";
import { syncSubscription } from "@/services/stripe-billing-service";

export function isSubscriptionEvent(type: string) {
  return type.startsWith("customer.subscription.");
}

export async function processStripeEvent(event: Stripe.Event) {
  const prior = await db.stripeWebhookEvent.findUnique({
    where: { stripeEventId: event.id },
  });
  if (prior?.processingStatus === "PROCESSED") return { duplicate: true };
  await db.stripeWebhookEvent.upsert({
    where: { stripeEventId: event.id },
    create: {
      stripeEventId: event.id,
      eventType: event.type,
      processingStatus: "PROCESSING",
    },
    update: { processingStatus: "PROCESSING", errorMessage: null },
  });
  try {
    if (isSubscriptionEvent(event.type)) {
      await syncSubscription(event.data.object as Stripe.Subscription);
    }
    await db.stripeWebhookEvent.update({
      where: { stripeEventId: event.id },
      data: { processingStatus: "PROCESSED", processedAt: new Date() },
    });
    return { duplicate: false };
  } catch {
    await db.stripeWebhookEvent.update({
      where: { stripeEventId: event.id },
      data: { processingStatus: "FAILED", errorMessage: "Processing failed." },
    });
    throw new Error("Webhook processing failed.");
  }
}
