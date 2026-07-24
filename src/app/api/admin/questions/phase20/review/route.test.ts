import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getActiveActor: vi.fn(),
  setDecision: vi.fn(),
  publish: vi.fn(),
}));
vi.mock("@/lib/permissions", () => ({
  getActiveActor: mocks.getActiveActor,
}));
vi.mock("@/services/phase22-review-service", () => ({
  Phase22ReviewError: class Phase22ReviewError extends Error {
    constructor(public readonly code: string) {
      super(code);
    }
  },
  setPhase22ReviewDecision: mocks.setDecision,
  publishPhase22Questions: mocks.publish,
}));

import { POST, PUT } from "@/app/api/admin/questions/phase20/review/route";

const request = (method: "PUT" | "POST", body: unknown) =>
  new Request("http://localhost/api/admin/questions/phase20/review", {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

describe("Phase22 review API authorization", () => {
  beforeEach(() => vi.clearAllMocks());

  it("rejects unauthenticated and EDITOR actors", async () => {
    mocks.getActiveActor.mockResolvedValueOnce(null);
    expect(
      (
        await PUT(
          request("PUT", {
            questionId: "q",
            version: 1,
            decision: "ON_HOLD",
            note: "",
          }),
        )
      ).status,
    ).toBe(401);
    mocks.getActiveActor.mockResolvedValueOnce({
      id: "editor",
      role: "EDITOR",
    });
    expect(
      (
        await POST(
          request("POST", {
            items: [{ questionId: "q", version: 1 }],
          }),
        )
      ).status,
    ).toBe(403);
  });

  it("allows ADMIN to save a decision", async () => {
    mocks.getActiveActor.mockResolvedValue({
      id: "admin",
      role: "ADMIN",
      isActive: true,
    });
    mocks.setDecision.mockResolvedValue({ version: 2 });
    const response = await PUT(
      request("PUT", {
        questionId: "q",
        version: 1,
        decision: "ACCEPTED",
        note: "",
      }),
    );
    expect(response.status).toBe(200);
    expect(mocks.setDecision).toHaveBeenCalledTimes(1);
  });
});
