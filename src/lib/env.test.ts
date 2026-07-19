import { describe, expect, it } from "vitest";

import { clientEnvSchema, serverEnvSchema } from "./env";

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
