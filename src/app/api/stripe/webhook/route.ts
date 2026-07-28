import { getStripeClient } from "@/lib/stripe";
import { getStripeSandboxConfig } from "@/lib/stripe-config";
import { handleStripeWebhookEvent } from "@/services/stripe-webhook-service";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const config = getStripeSandboxConfig();
  if (!config)
    return Response.json(
      { error: "STRIPE_SANDBOX_NOT_CONFIGURED" },
      { status: 503 },
    );
  const signature = request.headers.get("stripe-signature");
  if (!signature)
    return Response.json({ error: "INVALID_SIGNATURE" }, { status: 400 });
  const payload = await request.text();
  let event;
  try {
    event = getStripeClient().webhooks.constructEvent(
      payload,
      signature,
      config.webhookSecret,
    );
  } catch {
    return Response.json({ error: "INVALID_SIGNATURE" }, { status: 400 });
  }
  try {
    const result = await handleStripeWebhookEvent(event);
    return Response.json({ received: true, duplicate: result.duplicate });
  } catch {
    return Response.json(
      { error: "WEBHOOK_PROCESSING_FAILED" },
      { status: 500 },
    );
  }
}
