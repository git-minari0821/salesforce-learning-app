import { describe, expect, it } from "vitest";
import { getSubscriptionPeriodDisplay } from "@/lib/billing-subscription-display";

describe("subscription period display", () => {
  it("shows a scheduled cancellation without treating it as canceled", () => {
    expect(getSubscriptionPeriodDisplay(true)).toEqual({
      badge: "解約予定",
      dateLabel: "利用終了予定日",
      dateSuffix: "に終了予定",
      guidance: "終了日まではPro機能を利用できます",
    });
  });

  it("returns to the renewal display when cancellation is withdrawn", () => {
    expect(getSubscriptionPeriodDisplay(false)).toEqual({
      badge: null,
      dateLabel: "次回更新日",
      dateSuffix: "",
      guidance: null,
    });
  });
});
