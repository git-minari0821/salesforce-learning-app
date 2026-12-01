import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  checkAnswerRateLimit,
  checkFeedbackRateLimit,
  checkGenerationRateLimit,
  checkSessionCreateRateLimit,
  checkRateLimit,
  createUpstashStore,
  hashRateLimitKey,
  rateLimitPolicies,
  readUpstashConfig,
  resetRateLimit,
  setRateLimitStoreForTesting,
} from "./rate-limit";

describe("memory rate limit", () => {
  beforeEach(resetRateLimit);

  it("limits AI generation to five requests per admin in ten minutes", async () => {
    for (let index = 0; index < 5; index += 1)
      expect((await checkGenerationRateLimit("admin", index)).allowed).toBe(
        true,
      );
    expect((await checkGenerationRateLimit("admin", 5)).allowed).toBe(false);
    expect((await checkGenerationRateLimit("other", 5)).allowed).toBe(true);
  });

  it("limits session creation to thirty and feedback to twenty per ten minutes", async () => {
    for (let index = 0; index < 30; index += 1)
      expect((await checkSessionCreateRateLimit("user", index)).allowed).toBe(
        true,
      );
    expect((await checkSessionCreateRateLimit("user", 30)).allowed).toBe(false);
    for (let index = 0; index < 20; index += 1)
      expect((await checkFeedbackRateLimit("user", index)).allowed).toBe(true);
    expect((await checkFeedbackRateLimit("user", 20)).allowed).toBe(false);
    expect((await checkSessionCreateRateLimit("other", 30)).allowed).toBe(true);
  });

  it("allows requests again after the window", async () => {
    for (let index = 0; index < 5; index += 1)
      await checkGenerationRateLimit("admin", index);
    expect((await checkGenerationRateLimit("admin", 600_001)).allowed).toBe(
      true,
    );
  });

  it("limits answers to sixty per minute and keeps policies independent", async () => {
    for (let index = 0; index < 60; index += 1)
      expect((await checkAnswerRateLimit("user", index)).allowed).toBe(true);
    const blocked = await checkAnswerRateLimit("user", 60);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
    expect((await checkGenerationRateLimit("user", 60)).allowed).toBe(true);
    expect((await checkAnswerRateLimit("user", 60_001)).allowed).toBe(true);
  });
});

describe("upstash rate limit store", () => {
  const config = { url: "https://example.upstash.io/", token: "test-token" };

  function fakeFetch(count: number, ok = true) {
    return vi.fn(
      async () =>
        new Response(JSON.stringify([{ result: count }, { result: 1 }]), {
          status: ok ? 200 : 500,
        }),
    ) as unknown as typeof fetch & ReturnType<typeof vi.fn>;
  }

  it("sends INCR/PEXPIRE pipeline with a hashed key", async () => {
    const fetchImpl = fakeFetch(1);
    const store = createUpstashStore(config, fetchImpl);
    const result = await store.hit(
      rateLimitPolicies.contact,
      "email:someone@example.com",
      1_000,
    );
    expect(result.allowed).toBe(true);
    const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://example.upstash.io/pipeline");
    expect(init.headers).toMatchObject({ Authorization: "Bearer test-token" });
    const body = String(init.body);
    expect(body).not.toContain("someone@example.com");
    expect(body).toContain(hashRateLimitKey("email:someone@example.com"));
    expect(JSON.parse(body)[1]).toEqual([
      "PEXPIRE",
      expect.any(String),
      "600000",
    ]);
  });

  it("blocks when the counter exceeds the limit", async () => {
    const store = createUpstashStore(config, fakeFetch(6));
    const result = await store.hit(rateLimitPolicies.contact, "k", 0);
    expect(result).toEqual({ allowed: false, retryAfterSeconds: 600 });
  });

  it("throws on HTTP errors so callers can apply fail mode", async () => {
    const store = createUpstashStore(config, fakeFetch(1, false));
    await expect(store.hit(rateLimitPolicies.contact, "k", 0)).rejects.toThrow(
      "HTTP 500",
    );
  });
});

describe("store failure mode", () => {
  afterEach(() => setRateLimitStoreForTesting(null));

  it("fails closed for cost-sensitive policies and open for answers", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    setRateLimitStoreForTesting({
      hit: async () => {
        throw new Error("network down");
      },
    });
    expect(
      (await checkRateLimit(rateLimitPolicies.generation, "u")).allowed,
    ).toBe(false);
    expect((await checkRateLimit(rateLimitPolicies.answer, "u")).allowed).toBe(
      true,
    );
  });
});

describe("readUpstashConfig", () => {
  it("requires both url and token", () => {
    expect(
      readUpstashConfig({
        UPSTASH_REDIS_REST_URL: "https://x",
      }),
    ).toBeNull();
    expect(
      readUpstashConfig({
        UPSTASH_REDIS_REST_URL: "https://x",
        UPSTASH_REDIS_REST_TOKEN: "t",
      }),
    ).toEqual({ url: "https://x", token: "t" });
  });
});
