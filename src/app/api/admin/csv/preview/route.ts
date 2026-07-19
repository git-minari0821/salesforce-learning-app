import { NextResponse } from "next/server";
import { getActiveActor } from "@/lib/permissions";
import { decodeCsv, parseCsv } from "@/lib/csv";
import { validateCsvRows } from "@/services/csv-question-service";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const actor = await getActiveActor();
  if (!actor)
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  if (actor.role !== "ADMIN")
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File))
      return NextResponse.json({ error: "FILE_REQUIRED" }, { status: 400 });
    if (
      file.type &&
      ![
        "text/csv",
        "text/plain",
        "application/csv",
        "application/vnd.ms-excel",
        "application/octet-stream",
      ].includes(file.type)
    )
      return NextResponse.json({ error: "CSV_MIME_INVALID" }, { status: 400 });
    const parsed = parseCsv(decodeCsv(await file.arrayBuffer()));
    const result = await validateCsvRows(actor, parsed);
    return NextResponse.json({
      ...result,
      rowCount: parsed.rows.length,
      validCount: result.valid.length,
      errorRowCount: new Set(result.errors.map(({ line }) => line)).size,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "CSV_PREVIEW_FAILED" },
      { status: 400 },
    );
  }
}
