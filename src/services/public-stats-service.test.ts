import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ db: {} }));
import {
  computePublicLearningStats,
  formatPublicCount,
  PUBLIC_STATS_FALLBACK,
} from "@/services/public-stats-service";

describe("public learning stats", () => {
  it("counts only rows already filtered as public and checks mock pool size", () => {
    const result = computePublicLearningStats(
      [
        {
          mockExamEnabled: true,
          examQuestionCount: 60,
          updatedAt: new Date("2026-07-20T00:00:00Z"),
          publishedQuestionCount: 120,
          mockEligibleQuestionCount: 60,
        },
        {
          mockExamEnabled: true,
          examQuestionCount: 60,
          updatedAt: new Date("2026-07-21T00:00:00Z"),
          publishedQuestionCount: 60,
          mockEligibleQuestionCount: 59,
        },
      ],
      new Date("2026-07-22T00:00:00Z"),
    );
    expect(result).toEqual({
      publishedCertificationCount: 2,
      publishedQuestionCount: 180,
      mockExamEnabledCertificationCount: 1,
      lastUpdatedAt: "2026-07-22T00:00:00.000Z",
    });
  });

  it("represents the verified production-equivalent totals", () => {
    const rows = Array.from({ length: 21 }, (_, index) => ({
      mockExamEnabled: true,
      examQuestionCount: 60,
      updatedAt: new Date(
        `2026-07-${String(index + 1).padStart(2, "0")}T00:00:00Z`,
      ),
      publishedQuestionCount: index < 12 ? 120 : index < 15 ? 80 : 60,
      mockEligibleQuestionCount: 60,
    }));
    const result = computePublicLearningStats(rows, null);
    expect(result.publishedCertificationCount).toBe(21);
    expect(result.publishedQuestionCount).toBe(2_040);
    expect(result.mockExamEnabledCertificationCount).toBe(21);
  });

  it("formats Japanese thousands separators and exposes safe fallback", () => {
    expect(formatPublicCount(2_040)).toBe("2,040");
    expect(PUBLIC_STATS_FALLBACK).toMatchObject({
      publishedCertificationCount: 21,
      publishedQuestionCount: 2_040,
      mockExamEnabledCertificationCount: 21,
    });
  });
});
