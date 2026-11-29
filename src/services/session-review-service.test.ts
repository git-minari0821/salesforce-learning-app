import { describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.DATABASE_URL = "postgresql://user:password@localhost:5432/test";
  process.env.DIRECT_URL = "postgresql://user:password@localhost:5432/test";
  process.env.AUTH_SECRET = "test-secret-that-is-at-least-32-characters";
});
vi.mock("@/lib/db", () => ({ db: {} }));

import { sessionReviewFileSchema } from "./session-review-service";

describe("session review file", () => {
  const base = {
    certificationSlug: "google-cloud-digital-leader",
    reviewerModel: "claude-opus-5-5",
    reviews: [
      {
        questionId: "q1",
        decision: "ACCEPTED",
        score: 92,
        reasons: ["正答は公式ドキュメントと一致"],
      },
    ],
  };

  it("accepts a well-formed review", () => {
    expect(sessionReviewFileSchema.safeParse(base).success).toBe(true);
  });

  it("rejects out-of-range scores, unknown decisions and empty reasons", () => {
    for (const review of [
      { ...base.reviews[0], score: 101 },
      { ...base.reviews[0], decision: "MAYBE" },
      { ...base.reviews[0], reasons: [] },
    ])
      expect(
        sessionReviewFileSchema.safeParse({ ...base, reviews: [review] })
          .success,
      ).toBe(false);
  });
});
