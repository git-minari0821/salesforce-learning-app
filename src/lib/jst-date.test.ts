import { describe, expect, it } from "vitest";
import {
  calculateCurrentStreak,
  getJstDateKey,
  jstStartOfDay,
} from "@/lib/jst-date";

describe("Asia/Tokyo date calculations", () => {
  it("changes date at JST midnight", () => {
    expect(getJstDateKey(new Date("2026-01-01T14:59:59Z"))).toBe("2026-01-01");
    expect(getJstDateKey(new Date("2026-01-01T15:00:00Z"))).toBe("2026-01-02");
  });
  it("returns JST midnight as UTC", () =>
    expect(
      jstStartOfDay(new Date("2026-01-10T12:00:00Z"), 6).toISOString(),
    ).toBe("2026-01-03T15:00:00.000Z"));
  it("counts from today or yesterday and stops at a gap", () => {
    const now = new Date("2026-01-10T03:00:00Z");
    expect(
      calculateCurrentStreak(
        [
          new Date("2026-01-09T15:00:00Z"),
          new Date("2026-01-08T15:00:00Z"),
          new Date("2026-01-06T15:00:00Z"),
        ],
        now,
      ),
    ).toBe(2);
    expect(
      calculateCurrentStreak(
        [new Date("2026-01-08T15:00:00Z"), new Date("2026-01-07T15:00:00Z")],
        now,
      ),
    ).toBe(2);
  });
});
