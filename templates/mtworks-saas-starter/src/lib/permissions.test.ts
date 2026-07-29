import { describe, expect, it } from "vitest";
import {
  assertOwner,
  canAccessAdmin,
  OwnershipError,
} from "@/lib/permission-core";

describe("permissions", () => {
  it("allows only ADMIN into administration", () => {
    expect(canAccessAdmin("ADMIN")).toBe(true);
    expect(canAccessAdmin("USER")).toBe(false);
  });

  it("hides ownership mismatches as not found", () => {
    expect(() => assertOwner("owner", "owner")).not.toThrow();
    expect(() => assertOwner("owner", "other")).toThrow(OwnershipError);
  });
});
