import { NextResponse } from "next/server";
import { getActiveActor } from "@/lib/permissions";
import { decodeCsv, parseCsv } from "@/lib/csv";
import {
  importCsvRows,
  validateCsvRows,
} from "@/services/csv-question-service";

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
    const mode = form.get("mode") === "VALID_ONLY" ? "VALID_ONLY" : "ATOMIC";
    if (!(file instanceof File))
      return NextResponse.json({ error: "FILE_REQUIRED" }, { status: 400 });
    const parsed = parseCsv(decodeCsv(await file.arrayBuffer()));
    const validation = await validateCsvRows(actor, parsed);
    const result = await importCsvRows(actor, validation, mode);
    return NextResponse.json({ ...result, savedCount: result.saved.length });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "CSV_IMPORT_FAILED" },
      { status: 400 },
    );
  }
}
