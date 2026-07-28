import { describe, expect, it, vi } from "vitest";

const { getActiveActor, createCustomerPortalSession } = vi.hoisted(() => ({
  getActiveActor: vi.fn(),
  createCustomerPortalSession: vi.fn(),
}));
vi.mock("@/lib/permissions", () => ({ getActiveActor }));
vi.mock("@/services/stripe-billing-service", () => ({
  createCustomerPortalSession,
}));
vi.mock("@/lib/rate-limit", () => ({
  checkBillingRateLimit: () => ({ allowed: true, retryAfterSeconds: 0 }),
}));

import { POST } from "./route";

describe("POST /api/stripe/portal", () => {
  it("rejects unauthenticated requests", async () => {
    getActiveActor.mockResolvedValue(null);
    const response = await POST(
      new Request("http://localhost/api/stripe/portal", { method: "POST" }),
    );
    expect(response.status).toBe(401);
  });

  it("uses the authenticated user's stored customer only", async () => {
    getActiveActor.mockResolvedValue({ id: "user-1" });
    createCustomerPortalSession.mockResolvedValue(
      "https://billing.stripe.test/session",
    );
    const response = await POST(
      new Request("http://localhost/api/stripe/portal", {
        method: "POST",
        headers: { origin: "http://localhost" },
      }),
    );
    expect(await response.json()).toEqual({
      url: "https://billing.stripe.test/session",
    });
    expect(createCustomerPortalSession).toHaveBeenCalledWith("user-1");
  });
});
