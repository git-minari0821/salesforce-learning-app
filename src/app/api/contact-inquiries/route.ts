import { NextResponse } from "next/server";
import { getActiveActor } from "@/lib/permissions";
import { checkContactRateLimit } from "@/lib/rate-limit";
import { hasTrustedOrigin } from "@/lib/request-security";
import { contactInquirySchema } from "@/schemas/contact-inquiry";
import { createContactInquiry } from "@/services/contact-inquiry-service";

export const runtime = "nodejs";

function clientAddress(request: Request) {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown"
  );
}

export async function POST(request: Request) {
  if (!hasTrustedOrigin(request))
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  const parsed = contactInquirySchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success)
    return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  const ipLimit = await checkContactRateLimit(`ip:${clientAddress(request)}`);
  const emailLimit = await checkContactRateLimit(`email:${parsed.data.email}`);
  if (!ipLimit.allowed || !emailLimit.allowed)
    return NextResponse.json({ error: "RATE_LIMITED" }, { status: 429 });
  try {
    const result = await createContactInquiry(
      await getActiveActor(),
      parsed.data,
    );
    return NextResponse.json(result, { status: 201 });
  } catch {
    return NextResponse.json({ error: "SUBMISSION_FAILED" }, { status: 500 });
  }
}
