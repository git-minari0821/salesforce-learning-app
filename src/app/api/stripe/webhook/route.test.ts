import { describe, expect, it, vi } from "vitest";

const { constructEvent, handleStripeWebhookEvent } = vi.hoisted(() => ({
  constructEvent: vi.fn(),
  handleStripeWebhookEvent: vi.fn(),
}));
vi.mock("@/lib/stripe-config", () => ({
  getStripeSandboxConfig: () => ({ webhookSecret: "whsec_test" }),
}));
vi.mock("@/lib/stripe", () => ({
  getStripeClient: () => ({ webhooks: { constructEvent } }),
}));
vi.mock("@/services/stripe-webhook-service", () => ({
  handleStripeWebhookEvent,
}));

import { POST } from "./route";

describe("POST /api/stripe/webhook", () => {
  it("rejects a missing or invalid signature", async () => {
    expect(
      (
        await POST(
          new Request("http://localhost/api/stripe/webhook", {
            method: "POST",
            body: "{}",
          }),
        )
      ).status,
    ).toBe(400);
    constructEvent.mockImplementation(() => {
      throw new Error("bad signature");
    });
    const response = await POST(
      new Request("http://localhost/api/stripe/webhook", {
        method: "POST",
        body: "{}",
        headers: { "stripe-signature": "invalid" },
      }),
    );
    expect(response.status).toBe(400);
    expect(handleStripeWebhookEvent).not.toHaveBeenCalled();
  });
});
