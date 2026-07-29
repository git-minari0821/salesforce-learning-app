import { NextResponse } from "next/server";
import { requireUser } from "@/lib/permissions";
import { createCheckoutSession } from "@/services/stripe-billing-service";
export const runtime = "nodejs";
export async function POST() {
  const user = await requireUser();
  if (!user.email)
    return NextResponse.json({ error: "Email is required." }, { status: 400 });
  const session = await createCheckoutSession(user.id, user.email);
  return NextResponse.json({ url: session.url });
}
