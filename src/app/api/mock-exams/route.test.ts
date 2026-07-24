import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ actor: vi.fn(), create: vi.fn() }));
vi.mock("@/lib/permissions", () => ({ getActiveActor: mocks.actor }));
vi.mock("@/services/mock-exam-service", () => ({
  MockExamError: class MockExamError extends Error {
    constructor(
      public code: string,
      public details?: Record<string, number>,
    ) {
      super(code);
    }
  },
  createMockExamSession: mocks.create,
}));

import { POST } from "@/app/api/mock-exams/route";

const request = () =>
  new Request("http://localhost/api/mock-exams", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ certificationId: "certification" }),
  });

describe("POST /api/mock-exams", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.actor.mockResolvedValue({ id: "user", role: "USER", isActive: true });
    mocks.create.mockResolvedValue({ id: "exam", version: 1 });
  });

  it("returns 401 without an active user", async () => {
    mocks.actor.mockResolvedValue(null);
    expect((await POST(request())).status).toBe(401);
  });

  it.each(["USER", "EDITOR", "ADMIN"])(
    "allows active %s users to start an exam",
    async (role) => {
      mocks.actor.mockResolvedValue({ id: "actor", role, isActive: true });
      expect((await POST(request())).status).toBe(201);
      expect(mocks.create).toHaveBeenCalledWith(
        "actor",
        "certification",
        "FULL",
      );
    },
  );

  it("does not expose questions when the pool is insufficient", async () => {
    const { MockExamError } = await import("@/services/mock-exam-service");
    mocks.create.mockRejectedValue(
      new MockExamError("INSUFFICIENT_QUESTIONS", {
        required: 10,
        available: 2,
      }),
    );
    const response = await POST(request());
    expect(response.status).toBe(422);
    expect(await response.json()).toEqual({
      error: "INSUFFICIENT_QUESTIONS",
      details: { required: 10, available: 2 },
    });
  });
});
