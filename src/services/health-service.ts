import { db } from "@/lib/db";

export type DatabaseHealth =
  | { ok: true; latencyMs: number }
  | { ok: false; latencyMs: number; reason: "TIMEOUT" | "UNAVAILABLE" };

const DEFAULT_TIMEOUT_MS = 5_000;

type Probe = () => Promise<unknown>;

const defaultProbe: Probe = () => db.$queryRaw`SELECT 1`;

/**
 * DB疎通確認。Supabase無料プランの自動pause検知と、定期アクセスによる延命に使う。
 * 接続文字列やエラー詳細は返さない。
 */
export async function checkDatabaseHealth(
  probe: Probe = defaultProbe,
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<DatabaseHealth> {
  const startedAt = Date.now();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<"TIMEOUT">((resolve) => {
    timer = setTimeout(() => resolve("TIMEOUT"), timeoutMs);
  });
  try {
    const result = await Promise.race([
      probe().then(() => "OK" as const),
      timeout,
    ]);
    const latencyMs = Date.now() - startedAt;
    if (result === "TIMEOUT")
      return { ok: false, latencyMs, reason: "TIMEOUT" };
    return { ok: true, latencyMs };
  } catch (error) {
    console.error("[health] database probe failed", {
      error: error instanceof Error ? error.name : "unknown",
    });
    return {
      ok: false,
      latencyMs: Date.now() - startedAt,
      reason: "UNAVAILABLE",
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
}
