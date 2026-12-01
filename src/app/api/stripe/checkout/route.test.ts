import { beforeEach, describe, expect, it, vi } from "vitest";

const { getActiveActor, createCheckoutSession } = vi.hoisted(() => ({
  getActiveActor: vi.fn(),
  createCheckoutSession: vi.fn(),
}));
vi.mock("@/lib/permissions", () => ({ getActiveActor }));
vi.mock("@/services/stripe-billing-service", () => ({
  createCheckoutSession,
}));
vi.mock("@/lib/rate-limit", () => ({
  checkBillingRateLimit: () => ({ allowed: true, retryAfterSeconds: 0 }),
}));

import { POST } from "./route";

describe("POST /api/stripe/checkout", () => {
  beforeEach(() => vi.clearAllMocks());

  it("rejects unauthenticated requests", async () => {
    getActiveActor.mockResolvedValue(null);
    const response = await POST(
      new Request("http://localhost/api/stripe/checkout", { method: "POST" }),
    );
    expect(response.status).toBe(401);
  });

  it("refuses purchases while Pro is unavailable (beta)", async () => {
    getActiveActor.mockResolvedValue({ id: "user-1" });
    const response = await POST(
      new Request("http://localhost/api/stripe/checkout", {
        method: "POST",
        headers: { origin: "http://localhost" },
      }),
    );
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "PURCHASE_UNAVAILABLE" });
    expect(createCheckoutSession).not.toHaveBeenCalled();
  });

  it.skip("returns only a Checkout URL (re-enable with PRO_PURCHASE_AVAILABLE)", async () => {
    getActiveActor.mockResolvedValue({
      id: "user-1",
      email: "user@example.invalid",
      name: "User",
    });
    createCheckoutSession.mockResolvedValue("https://checkout.stripe.test/x");
    const response = await POST(
      new Request("http://localhost/api/stripe/checkout", {
        method: "POST",
        headers: { origin: "http://localhost" },
      }),
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      url: "https://checkout.stripe.test/x",
    });
  });

  it.skip("does not create a second subscription", async () => {
    getActiveActor.mockResolvedValue({ id: "user-1" });
    createCheckoutSession.mockRejectedValue(new Error("SUBSCRIPTION_EXISTS"));
    const response = await POST(
      new Request("http://localhost/api/stripe/checkout", {
        method: "POST",
        headers: { origin: "http://localhost" },
      }),
    );
    expect(response.status).toBe(409);
  });
});
