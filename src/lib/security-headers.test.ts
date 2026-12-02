import { describe, expect, it } from "vitest";
import {
  BASELINE_CSP,
  buildContentSecurityPolicy,
  getSecurityHeaders,
} from "./security-headers";

function headerMap(entries: { key: string; value: string }[]) {
  return Object.fromEntries(entries.map(({ key, value }) => [key, value]));
}

describe("security headers", () => {
  it("sets the baseline hardening headers", () => {
    const headers = headerMap(getSecurityHeaders());
    expect(headers["X-Content-Type-Options"]).toBe("nosniff");
    expect(headers["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["X-Frame-Options"]).toBe("SAMEORIGIN");
    expect(headers["Permissions-Policy"]).toContain("camera=()");
    expect(headers["Permissions-Policy"]).toContain("microphone=()");
  });

  it("enforces only the baseline CSP while the full policy is report-only", () => {
    const headers = headerMap(getSecurityHeaders({ enforceFullCsp: false }));
    expect(headers["Content-Security-Policy"]).toBe(BASELINE_CSP);
    expect(headers["Content-Security-Policy-Report-Only"]).toContain(
      "script-src",
    );
  });

  it("enforces the full CSP when enabled", () => {
    const headers = headerMap(getSecurityHeaders({ enforceFullCsp: true }));
    expect(headers["Content-Security-Policy"]).toContain("script-src");
    expect(headers["Content-Security-Policy-Report-Only"]).toBeUndefined();
  });

  it("allows Google sign-in, Stripe and analytics hosts", () => {
    const csp = buildContentSecurityPolicy();
    expect(csp).toContain("form-action 'self' https://accounts.google.com");
    expect(csp).toContain("https://checkout.stripe.com");
    expect(csp).toContain("https://js.stripe.com");
    expect(csp).toContain("https://www.googletagmanager.com");
    expect(csp).toContain("https://*.clarity.ms");
    expect(csp).toContain("frame-ancestors 'self'");
    expect(csp).toContain("object-src 'none'");
  });

  it("allows eval and websockets only in development", () => {
    expect(buildContentSecurityPolicy()).not.toContain("'unsafe-eval'");
    expect(buildContentSecurityPolicy()).not.toContain("ws:");
    const dev = buildContentSecurityPolicy({ isDev: true });
    expect(dev).toContain("'unsafe-eval'");
    expect(dev).toContain("ws:");
  });
});
