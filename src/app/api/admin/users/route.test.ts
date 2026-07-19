import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  actor: vi.fn(),
  update: vi.fn(),
}));
vi.mock("@/lib/permissions", () => ({ getActiveActor: mocks.actor }));
vi.mock("@/services/user-admin-service", () => ({
  UserAdminError: class UserAdminError extends Error {
    constructor(public code: string) {
      super(code);
    }
  },
  updateManagedUser: mocks.update,
}));

import { PUT } from "@/app/api/admin/users/route";

const request = () =>
  new Request("http://localhost/api/admin/users", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      userId: "target-user",
      role: "EDITOR",
      isActive: true,
      version: 1,
    }),
  });

describe("PUT /api/admin/users", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.actor.mockResolvedValue({
      id: "admin",
      role: "ADMIN",
      isActive: true,
      version: 1,
    });
    mocks.update.mockResolvedValue({ id: "target-user", version: 2 });
  });

  it("returns 401 without an active user", async () => {
    mocks.actor.mockResolvedValue(null);
    expect((await PUT(request())).status).toBe(401);
  });

  it.each(["USER", "EDITOR"])("returns 403 for %s", async (role) => {
    mocks.actor.mockResolvedValue({
      id: "actor",
      role,
      isActive: true,
      version: 1,
    });
    expect((await PUT(request())).status).toBe(403);
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("lets an administrator perform a validated update", async () => {
    const response = await PUT(request());
    expect(response.status).toBe(200);
    expect(mocks.update).toHaveBeenCalledWith(
      expect.objectContaining({ role: "ADMIN" }),
      expect.objectContaining({
        userId: "target-user",
        role: "EDITOR",
        version: 1,
        requestId: expect.any(String),
      }),
    );
  });
});
