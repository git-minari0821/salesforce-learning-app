import { NextResponse } from "next/server";
import { getActiveActor } from "@/lib/permissions";
import { encodeCsv } from "@/lib/csv";
import { exportQuestionRecords } from "@/services/csv-question-service";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const actor = await getActiveActor();
  if (!actor)
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  if (actor.role !== "ADMIN")
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  const search = new URL(request.url).searchParams;
  const status = search.get("status") ?? "";
  const difficulty = search.get("difficulty") ?? "";
  if (
    status &&
    !["DRAFT", "IN_REVIEW", "PUBLISHED", "ARCHIVED"].includes(status)
  )
    return NextResponse.json({ error: "INVALID_STATUS" }, { status: 400 });
  if (difficulty && !["EASY", "MEDIUM", "HARD"].includes(difficulty))
    return NextResponse.json({ error: "INVALID_DIFFICULTY" }, { status: 400 });
  const records = await exportQuestionRecords(actor, {
    q: search.get("q") ?? "",
    certificationId: search.get("certificationId") ?? "",
    categoryId: search.get("categoryId") ?? "",
    status,
    difficulty,
    ids: search.get("ids")?.split(",").filter(Boolean),
  });
  return new NextResponse(encodeCsv(records), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="questions.csv"',
      "Cache-Control": "no-store",
      "X-Export-Count": String(records.length),
    },
  });
}
