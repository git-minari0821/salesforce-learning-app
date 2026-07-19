import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  transaction: vi.fn(),
  tx: null as unknown,
}));
vi.mock("@/lib/db", () => ({
  db: {
    $transaction: async (callback: (tx: unknown) => unknown) => {
      mocks.transaction(callback);
      return callback(mocks.tx);
    },
  },
}));

import type { Actor } from "@/lib/permissions";
import {
  updateManagedUser,
  UserAdminError,
} from "@/services/user-admin-service";

const admin: Actor = {
  id: "actor-admin",
  name: "Admin",
  email: null,
  role: "ADMIN",
  isActive: true,
  version: 1,
};

function input(overrides: Record<string, unknown> = {}) {
  return {
    userId: "target-user",
    role: "EDITOR" as const,
    isActive: true,
    version: 2,
    note: "review team",
    ...overrides,
  };
}

function mockTransaction(
  target: {
    role: "USER" | "EDITOR" | "ADMIN";
    isActive: boolean;
    version: number;
  },
  activeAdmins = 2,
) {
  const tx = {
    user: {
      findUnique: vi.fn().mockResolvedValue({ id: "target-user", ...target }),
      count: vi.fn().mockResolvedValue(activeAdmins),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
    userRoleChangeLog: { create: vi.fn().mockResolvedValue({}) },
    session: { deleteMany: vi.fn().mockResolvedValue({ count: 1 }) },
  };
  mocks.tx = tx;
  return tx;
}

describe("user administration", () => {
  beforeEach(() => mocks.transaction.mockReset());

  it("rejects self-demotion and self-disable before touching the database", async () => {
    await expect(
      updateManagedUser(admin, input({ userId: admin.id, role: "USER" })),
    ).rejects.toMatchObject({ code: "SELF_CHANGE_FORBIDDEN" });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("protects the last active administrator", async () => {
    mockTransaction({ role: "ADMIN", isActive: true, version: 2 }, 1);
    await expect(
      updateManagedUser(admin, input({ role: "EDITOR" })),
    ).rejects.toMatchObject({ code: "LAST_ACTIVE_ADMIN" });
  });

  it("rejects stale versions with optimistic locking", async () => {
    mockTransaction({ role: "USER", isActive: true, version: 3 });
    await expect(updateManagedUser(admin, input())).rejects.toMatchObject({
      code: "VERSION_CONFLICT",
    });
  });

  it("updates a role and writes an audit record", async () => {
    const tx = mockTransaction({ role: "USER", isActive: true, version: 2 });
    await expect(updateManagedUser(admin, input())).resolves.toEqual({
      id: "target-user",
      version: 3,
    });
    expect(tx.user.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "target-user", version: 2 } }),
    );
    expect(tx.userRoleChangeLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        actionType: "ROLE_CHANGED",
        previousRole: "USER",
        newRole: "EDITOR",
      }),
    });
  });

  it("revokes sessions when disabling without deleting learning data", async () => {
    const tx = mockTransaction({ role: "USER", isActive: true, version: 2 });
    await updateManagedUser(admin, input({ role: "USER", isActive: false }));
    expect(tx.session.deleteMany).toHaveBeenCalledWith({
      where: { userId: "target-user" },
    });
    expect(tx.userRoleChangeLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ actionType: "USER_DISABLED" }),
    });
  });

  it("rejects non-admin actors", async () => {
    const editor = { ...admin, role: "EDITOR" as const };
    await expect(updateManagedUser(editor, input())).rejects.toBeInstanceOf(
      UserAdminError,
    );
    expect(mocks.transaction).not.toHaveBeenCalled();
  });
});
