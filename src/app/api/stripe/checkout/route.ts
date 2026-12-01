import { PRO_PURCHASE_AVAILABLE } from "@/lib/billing";
import { getActiveActor } from "@/lib/permissions";
import { checkBillingRateLimit } from "@/lib/rate-limit";
import { hasTrustedOrigin } from "@/lib/request-security";
import { createCheckoutSession } from "@/services/stripe-billing-service";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const actor = await getActiveActor();
  if (!actor) return Response.json({ error: "UNAUTHORIZED" }, { status: 401 });
  if (!hasTrustedOrigin(request))
    return Response.json({ error: "INVALID_ORIGIN" }, { status: 403 });
  // β公開中は購入を受け付けない（UI を回避した直接呼び出しもここで止める）。
  if (!PRO_PURCHASE_AVAILABLE)
    return Response.json({ error: "PURCHASE_UNAVAILABLE" }, { status: 403 });
  const rate = await checkBillingRateLimit(`checkout:${actor.id}`);
  if (!rate.allowed)
    return Response.json(
      { error: "RATE_LIMITED", retryAfter: rate.retryAfterSeconds },
      { status: 429 },
    );
  try {
    return Response.json({
      url: await createCheckoutSession({
        id: actor.id,
        email: actor.email,
        name: actor.name,
      }),
    });
  } catch (error) {
    const code = error instanceof Error ? error.message : "STRIPE_UNAVAILABLE";
    if (code === "SUBSCRIPTION_EXISTS")
      return Response.json({ error: code }, { status: 409 });
    if (code === "STRIPE_SANDBOX_NOT_CONFIGURED")
      return Response.json({ error: code }, { status: 503 });
    return Response.json({ error: "CHECKOUT_UNAVAILABLE" }, { status: 502 });
  }
}
