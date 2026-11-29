import { NextResponse } from "next/server";
import { getActiveActor } from "@/lib/permissions";
import { checkGenerationRateLimit } from "@/lib/rate-limit";
import { aiGenerateRequestSchema } from "@/schemas/ai-generation";
import { generateQuestionDrafts } from "@/services/ai-generation-service";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const actor = await getActiveActor();
  if (!actor)
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  if (actor.role !== "ADMIN")
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  const rate = await checkGenerationRateLimit(actor.id);
  if (!rate.allowed)
    return NextResponse.json(
      { error: "RATE_LIMITED", retryAfterSeconds: rate.retryAfterSeconds },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      },
    );
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }
  const parsed = aiGenerateRequestSchema.safeParse(json);
  if (!parsed.success)
    return NextResponse.json(
      { error: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message },
      { status: 400 },
    );
  try {
    return NextResponse.json(await generateQuestionDrafts(actor, parsed.data));
  } catch (error) {
    const code =
      error instanceof Error ? error.message : "AI_GENERATION_FAILED";
    const status =
      code === "AI_NOT_CONFIGURED" ? 503 : code === "AI_TIMEOUT" ? 504 : 502;
    return NextResponse.json({ error: code }, { status });
  }
}
