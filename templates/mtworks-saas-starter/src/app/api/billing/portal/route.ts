import { NextResponse } from "next/server";
import { requireUser } from "@/lib/permissions";
import { createPortalSession } from "@/services/stripe-billing-service";
export const runtime = "nodejs";
export async function POST() {
  const user = await requireUser();
  const session = await createPortalSession(user.id);
  return NextResponse.json({ url: session.url });
}
