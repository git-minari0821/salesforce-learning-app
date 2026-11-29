import { NextResponse } from "next/server";
import { checkDatabaseHealth } from "@/services/health-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * 死活監視・Supabase pause 検知・定期アクセス（Vercel Cron）用。
 * 認証不要。DBの可否だけを返し、接続情報やエラー詳細は返さない。
 */
export async function GET() {
  const database = await checkDatabaseHealth();
  const body = database.ok
    ? { status: "ok", database: "ok", latencyMs: database.latencyMs }
    : {
        status: "degraded",
        database: database.reason === "TIMEOUT" ? "timeout" : "unavailable",
      };
  if (!database.ok)
    console.error("[health] database unavailable", {
      reason: database.reason,
      latencyMs: database.latencyMs,
    });
  return NextResponse.json(body, {
    status: database.ok ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}
