import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ db: {} }));

import { checkDatabaseHealth } from "./health-service";

describe("checkDatabaseHealth", () => {
  it("reports ok when the probe resolves", async () => {
    const result = await checkDatabaseHealth(async () => 1);
    expect(result.ok).toBe(true);
  });

  it("reports unavailable when the probe throws", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const result = await checkDatabaseHealth(async () => {
      throw new Error("Can't reach database server");
    });
    expect(result).toMatchObject({ ok: false, reason: "UNAVAILABLE" });
  });

  it("reports timeout when the probe hangs", async () => {
    const result = await checkDatabaseHealth(
      () => new Promise(() => undefined),
      10,
    );
    expect(result).toMatchObject({ ok: false, reason: "TIMEOUT" });
  });
});
