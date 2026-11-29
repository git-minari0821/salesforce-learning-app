import { getActiveActor } from "@/lib/permissions";
import { checkBillingRateLimit } from "@/lib/rate-limit";
import { hasTrustedOrigin } from "@/lib/request-security";
import { createCustomerPortalSession } from "@/services/stripe-billing-service";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const actor = await getActiveActor();
  if (!actor) return Response.json({ error: "UNAUTHORIZED" }, { status: 401 });
  if (!hasTrustedOrigin(request))
    return Response.json({ error: "INVALID_ORIGIN" }, { status: 403 });
  const rate = await checkBillingRateLimit(`portal:${actor.id}`);
  if (!rate.allowed)
    return Response.json({ error: "RATE_LIMITED" }, { status: 429 });
  try {
    return Response.json({ url: await createCustomerPortalSession(actor.id) });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    if (code === "STRIPE_CUSTOMER_NOT_FOUND")
      return Response.json({ error: code }, { status: 404 });
    if (code === "STRIPE_SANDBOX_NOT_CONFIGURED")
      return Response.json({ error: code }, { status: 503 });
    return Response.json({ error: "PORTAL_UNAVAILABLE" }, { status: 502 });
  }
}
