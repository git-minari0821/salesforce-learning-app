import { NextResponse } from "next/server";
import { getActiveActor } from "@/lib/permissions";
import { getDashboardStats } from "@/services/statistics-service";

export async function GET() {
  const actor = await getActiveActor();
  if (!actor)
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED" } },
      { status: 401 },
    );
  return NextResponse.json(await getDashboardStats(actor.id));
}
