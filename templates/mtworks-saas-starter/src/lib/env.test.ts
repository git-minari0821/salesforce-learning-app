import { describe, expect, it } from "vitest";
import { getAppConfig, getServerEnv, isAuthConfigured } from "@/lib/env";

describe("environment configuration", () => {
  it("builds safely without external service values", () => {
    const env = getServerEnv({});
    expect(env.APP_NAME).toBe("MTWorks SaaS Starter");
    expect(env.BILLING_ENFORCEMENT_ENABLED).toBe(false);
  });

  it("detects a complete auth configuration", () => {
    expect(
      isAuthConfigured({
        AUTH_SECRET: "a-secret-with-at-least-thirty-two-characters",
        AUTH_GOOGLE_ID: "client-id-placeholder",
        AUTH_GOOGLE_SECRET: "client-secret-placeholder",
      }),
    ).toBe(true);
    expect(isAuthConfigured({})).toBe(false);
  });

  it("uses safe application defaults", () => {
    expect(getAppConfig({}).url).toBe("http://localhost:3000");
  });
});
