import { describe, expect, it } from "vitest";
import {
  canEditQuestion,
  canManageUsers,
  canPublishQuestion,
} from "@/lib/role-permissions";

describe("role permissions", () => {
  it("keeps learner access separate from management access", () => {
    expect(canEditQuestion("USER")).toBe(false);
    expect(canPublishQuestion("USER")).toBe(false);
    expect(canManageUsers("USER")).toBe(false);
  });

  it("lets editors edit but not publish or manage users", () => {
    expect(canEditQuestion("EDITOR")).toBe(true);
    expect(canPublishQuestion("EDITOR")).toBe(false);
    expect(canManageUsers("EDITOR")).toBe(false);
  });

  it("gives administrators all management capabilities", () => {
    expect(canEditQuestion("ADMIN")).toBe(true);
    expect(canPublishQuestion("ADMIN")).toBe(true);
    expect(canManageUsers("ADMIN")).toBe(true);
  });
});
