import { describe, expect, it } from "vitest";

import {
  assertProductionBuildRequirements,
  clientEnvSchema,
  findMissingProductionRequirements,
  serverEnvSchema,
} from "./env";

describe("environment schemas", () => {
  it("accepts the documented required values", () => {
    const server = serverEnvSchema.parse({
      DATABASE_URL: "postgresql://user:password@localhost:5432/app",
      DIRECT_URL: "postgresql://user:password@localhost:5432/app",
      AUTH_SECRET: "a-secure-secret-that-is-at-least-32-characters",
    });
    expect(server.APP_TIMEZONE).toBe("Asia/Tokyo");
  });

  it("rejects an invalid public application URL", () => {
    expect(() =>
      clientEnvSchema.parse({ NEXT_PUBLIC_APP_URL: "invalid" }),
    ).toThrow();
  });
});

describe("production build requirements", () => {
  it("requires Upstash only on Vercel production", () => {
    expect(
      findMissingProductionRequirements({
        VERCEL_ENV: "preview",
      }),
    ).toEqual([]);
    expect(findMissingProductionRequirements({})).toEqual([]);
    expect(
      findMissingProductionRequirements({
        VERCEL_ENV: "production",
        UPSTASH_REDIS_REST_URL: "https://x",
      }),
    ).toEqual(["UPSTASH_REDIS_REST_TOKEN"]);
  });

  it("throws without leaking values", () => {
    expect(() =>
      assertProductionBuildRequirements({
        VERCEL_ENV: "production",
      }),
    ).toThrow(/UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN/);
    expect(() =>
      assertProductionBuildRequirements({
        VERCEL_ENV: "production",
        UPSTASH_REDIS_REST_URL: "https://x",
        UPSTASH_REDIS_REST_TOKEN: "t",
      }),
    ).not.toThrow();
  });
});
