import { createHash } from "node:crypto";

/**
 * レート制限。
 *
 * - UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN が設定されていれば、
 *   全インスタンス共通の Upstash Redis（固定ウィンドウ）を使う。
 * - 未設定時はプロセスメモリへフォールバックする（開発・テスト・Preview用）。
 *   Vercel Production の build は `assertProductionBuildRequirements` で
 *   Upstash 未設定を拒否するため、本番でメモリ動作にはならない。
 * - 外部へ送るキーは SHA-256 でハッシュし、メールアドレスやIPを平文で送らない。
 */

export type RateLimitResult = { allowed: boolean; retryAfterSeconds: number };

export type RateLimitPolicy = {
  name: string;
  limit: number;
  windowMs: number;
  /** 共有ストア障害時に拒否するか。コスト・課金系は true、学習継続系は false。 */
  failClosed: boolean;
};

export const rateLimitPolicies = {
  generation: {
    name: "generation",
    limit: 5,
    windowMs: 10 * 60_000,
    failClosed: true,
  },
  billing: {
    name: "billing",
    limit: 5,
    windowMs: 10 * 60_000,
    failClosed: true,
  },
  contact: {
    name: "contact",
    limit: 5,
    windowMs: 10 * 60_000,
    failClosed: true,
  },
  answer: { name: "answer", limit: 60, windowMs: 60_000, failClosed: false },
  /** 演習・復習・模試セッションの作成（DB 行を作るため上限を設ける）。 */
  sessionCreate: {
    name: "session-create",
    limit: 30,
    windowMs: 10 * 60_000,
    failClosed: false,
  },
  /** 問題への誤り報告。 */
  feedback: {
    name: "question-feedback",
    limit: 20,
    windowMs: 10 * 60_000,
    failClosed: false,
  },
  mockExamAnswer: {
    name: "mock-exam-answer",
    limit: 120,
    windowMs: 60_000,
    failClosed: false,
  },
} as const satisfies Record<string, RateLimitPolicy>;

type RateLimitStore = {
  hit(
    policy: RateLimitPolicy,
    key: string,
    now: number,
  ): Promise<RateLimitResult>;
};

const memoryBuckets = new Map<string, number[]>();

export const memoryStore: RateLimitStore = {
  async hit(policy, key, now) {
    const bucketKey = `${policy.name}:${key}`;
    const current = (memoryBuckets.get(bucketKey) ?? []).filter(
      (time) => now - time < policy.windowMs,
    );
    if (current.length >= policy.limit) {
      memoryBuckets.set(bucketKey, current);
      return {
        allowed: false,
        retryAfterSeconds: Math.ceil(
          (policy.windowMs - (now - current[0])) / 1000,
        ),
      };
    }
    current.push(now);
    memoryBuckets.set(bucketKey, current);
    return { allowed: true, retryAfterSeconds: 0 };
  },
};

export function hashRateLimitKey(key: string) {
  return createHash("sha256").update(key).digest("hex").slice(0, 32);
}

type UpstashConfig = { url: string; token: string };

export function createUpstashStore(
  config: UpstashConfig,
  fetchImpl: typeof fetch = fetch,
): RateLimitStore {
  const endpoint = `${config.url.replace(/\/+$/, "")}/pipeline`;
  return {
    async hit(policy, key, now) {
      const windowIndex = Math.floor(now / policy.windowMs);
      const redisKey = `rl:${policy.name}:${hashRateLimitKey(key)}:${windowIndex}`;
      const response = await fetchImpl(endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${config.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify([
          ["INCR", redisKey],
          ["PEXPIRE", redisKey, String(policy.windowMs)],
        ]),
        cache: "no-store",
        signal: AbortSignal.timeout(2_000),
      });
      if (!response.ok)
        throw new Error(`Upstash rate limit failed: HTTP ${response.status}`);
      const payload = (await response.json()) as Array<{
        result?: unknown;
        error?: string;
      }>;
      const count = Number(payload[0]?.result);
      if (!Number.isFinite(count) || payload[0]?.error)
        throw new Error("Upstash rate limit failed: invalid response");
      if (count > policy.limit) {
        const windowEnd = (windowIndex + 1) * policy.windowMs;
        return {
          allowed: false,
          retryAfterSeconds: Math.max(1, Math.ceil((windowEnd - now) / 1000)),
        };
      }
      return { allowed: true, retryAfterSeconds: 0 };
    },
  };
}

export function readUpstashConfig(
  env: Record<string, string | undefined> = process.env,
): UpstashConfig | null {
  const url = env.UPSTASH_REDIS_REST_URL?.trim();
  const token = env.UPSTASH_REDIS_REST_TOKEN?.trim();
  return url && token ? { url, token } : null;
}

let overrideStore: RateLimitStore | null = null;
let cachedUpstash: { config: UpstashConfig; store: RateLimitStore } | null =
  null;

function resolveStore(): RateLimitStore {
  if (overrideStore) return overrideStore;
  const config = readUpstashConfig();
  if (!config) return memoryStore;
  if (
    !cachedUpstash ||
    cachedUpstash.config.url !== config.url ||
    cachedUpstash.config.token !== config.token
  )
    cachedUpstash = { config, store: createUpstashStore(config) };
  return cachedUpstash.store;
}

/** テスト専用: ストアを差し替える。null で既定へ戻す。 */
export function setRateLimitStoreForTesting(store: RateLimitStore | null) {
  overrideStore = store;
}

export async function checkRateLimit(
  policy: RateLimitPolicy,
  key: string,
  now = Date.now(),
): Promise<RateLimitResult> {
  const store = resolveStore();
  try {
    return await store.hit(policy, key, now);
  } catch (error) {
    // 秘密値・キー原文は出さず、ポリシー名とエラー種別だけを記録する。
    console.error("[rate-limit] shared store unavailable", {
      policy: policy.name,
      error: error instanceof Error ? error.message : "unknown",
    });
    return policy.failClosed
      ? { allowed: false, retryAfterSeconds: 60 }
      : { allowed: true, retryAfterSeconds: 0 };
  }
}

export function resetRateLimit() {
  memoryBuckets.clear();
}

export const checkGenerationRateLimit = (key: string, now?: number) =>
  checkRateLimit(rateLimitPolicies.generation, key, now);
export const checkBillingRateLimit = (key: string, now?: number) =>
  checkRateLimit(rateLimitPolicies.billing, key, now);
export const checkContactRateLimit = (key: string, now?: number) =>
  checkRateLimit(rateLimitPolicies.contact, key, now);
export const checkAnswerRateLimit = (key: string, now?: number) =>
  checkRateLimit(rateLimitPolicies.answer, key, now);
export const checkSessionCreateRateLimit = (key: string, now?: number) =>
  checkRateLimit(rateLimitPolicies.sessionCreate, key, now);
export const checkFeedbackRateLimit = (key: string, now?: number) =>
  checkRateLimit(rateLimitPolicies.feedback, key, now);
export const checkMockExamAnswerRateLimit = (key: string, now?: number) =>
  checkRateLimit(rateLimitPolicies.mockExamAnswer, key, now);

/** 既存テスト互換。 */
export const resetGenerationRateLimit = resetRateLimit;
export const resetBillingRateLimit = resetRateLimit;
export const resetContactRateLimit = resetRateLimit;
