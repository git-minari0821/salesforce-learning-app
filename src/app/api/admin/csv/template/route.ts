import { NextResponse } from "next/server";
import { getActiveActor } from "@/lib/permissions";
import { csvTemplate } from "@/lib/csv";

export const runtime = "nodejs";

export async function GET() {
  const actor = await getActiveActor();
  if (!actor)
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  if (actor.role !== "ADMIN")
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  return new NextResponse(csvTemplate(), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="question-template.csv"',
      "Cache-Control": "no-store",
    },
  });
}
