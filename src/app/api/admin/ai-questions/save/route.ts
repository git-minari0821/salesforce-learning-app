import { NextResponse } from "next/server";
import { getActiveActor } from "@/lib/permissions";
import { aiDraftSaveSchema } from "@/schemas/ai-generation";
import { saveAiDrafts } from "@/services/ai-generation-service";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const actor = await getActiveActor();
  if (!actor)
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  if (actor.role !== "ADMIN")
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }
  const parsed = aiDraftSaveSchema.safeParse(json);
  if (!parsed.success)
    return NextResponse.json(
      { error: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message },
      { status: 400 },
    );
  const results = await saveAiDrafts(actor, parsed.data);
  return NextResponse.json({
    results,
    savedCount: results.filter((item) => "id" in item).length,
  });
}
