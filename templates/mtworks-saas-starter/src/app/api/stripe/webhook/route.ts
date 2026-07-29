import { NextResponse } from "next/server";
import { getStripeClient } from "@/lib/stripe";
import { processStripeEvent } from "@/services/stripe-webhook-service";
export const runtime = "nodejs";
export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  if (!signature)
    return NextResponse.json({ error: "Signature required." }, { status: 400 });
  const raw = await request.text();
  try {
    const { client, config } = getStripeClient();
    const event = client.webhooks.constructEvent(
      raw,
      signature,
      config.webhookSecret,
    );
    await processStripeEvent(event);
    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json({ error: "Webhook rejected." }, { status: 400 });
  }
}
