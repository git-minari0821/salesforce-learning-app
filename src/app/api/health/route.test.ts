import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ health: vi.fn() }));
vi.mock("@/services/health-service", () => ({
  checkDatabaseHealth: mocks.health,
}));

import { GET } from "./route";

describe("GET /api/health", () => {
  beforeEach(() => {
    mocks.health.mockReset();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  it("returns 200 when the database responds", async () => {
    mocks.health.mockResolvedValue({ ok: true, latencyMs: 12 });
    const response = await GET();
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toEqual({
      status: "ok",
      database: "ok",
      latencyMs: 12,
    });
  });

  it("returns 503 without internal details when the database is paused", async () => {
    mocks.health.mockResolvedValue({
      ok: false,
      latencyMs: 5000,
      reason: "TIMEOUT",
    });
    const response = await GET();
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({
      status: "degraded",
      database: "timeout",
    });
  });
});
