import { describe, expect, it } from "vitest";
import {
  BILLING_DISABLED_NOTICE,
  getPlanStatusDisplay,
} from "@/lib/plan-status-display";

const now = new Date("2026-11-30T00:00:00Z");
const past = new Date("2026-10-15T00:00:00Z");
const future = new Date("2026-12-15T00:00:00Z");

describe("plan status display (billing enforcement disabled)", () => {
  it("shows a single Free plan with the shared notice when there is no subscription", () => {
    const display = getPlanStatusDisplay(null, { now });
    expect(display.planLabel).toBe("Free");
    expect(display.summary).toBe(
      "正式提供前のため、全資格・全機能を無料で利用中です。",
    );
    expect(display.notice).toBe(BILLING_DISABLED_NOTICE);
    expect(display.rows).toEqual([]);
    expect(display.action).toBe("CHECKOUT");
  });

  it("does not show the price or a past renewal date for a canceled test subscription", () => {
    const display = getPlanStatusDisplay(
      { status: "CANCELED", cancelAtPeriodEnd: false, currentPeriodEnd: past },
      { now },
    );
    expect(display.planLabel).toBe("Free");
    // FREE と CANCELED を並べず、プランは1つ・解約済みは履歴として1行だけ
    expect(display.rows).toEqual([
      { label: "Pro のテスト契約", value: "解約済み（2026/10/15 終了）" },
    ]);
    const text = JSON.stringify(display);
    expect(text).not.toContain("¥980");
    expect(text).not.toContain("次回更新日");
    expect(text).not.toContain("CANCELED");
    expect(display.action).toBe("CHECKOUT");
  });

  it("shows the test price and a future renewal date for an active subscription", () => {
    const display = getPlanStatusDisplay(
      { status: "ACTIVE", cancelAtPeriodEnd: false, currentPeriodEnd: future },
      { now },
    );
    expect(display.planLabel).toBe("Pro");
    expect(display.rows).toEqual([
      { label: "契約状態", value: "契約中" },
      { label: "月額料金", value: "¥980（テスト環境のため請求なし）" },
      { label: "次回更新日", value: "2026/12/15" },
    ]);
    expect(display.action).toBe("PORTAL");
  });

  it("hides a renewal date that is already in the past", () => {
    const display = getPlanStatusDisplay(
      { status: "ACTIVE", cancelAtPeriodEnd: false, currentPeriodEnd: past },
      { now },
    );
    expect(display.rows.map(({ label }) => label)).toEqual([
      "契約状態",
      "月額料金",
    ]);
  });

  it("explains a scheduled cancellation", () => {
    const display = getPlanStatusDisplay(
      { status: "ACTIVE", cancelAtPeriodEnd: true, currentPeriodEnd: future },
      { now },
    );
    expect(display.rows.at(-1)).toEqual({
      label: "利用終了予定日",
      value: "2026/12/15に終了予定",
    });
    expect(display.guidance).toBe("終了日まではPro機能を利用できます");
  });

  it("sends past-due users to the portal while keeping them on Free", () => {
    const display = getPlanStatusDisplay(
      { status: "PAST_DUE", cancelAtPeriodEnd: false, currentPeriodEnd: past },
      { now },
    );
    expect(display.planLabel).toBe("Free");
    expect(display.rows).toEqual([
      { label: "Pro のテスト契約", value: "支払い確認中" },
    ]);
    expect(display.action).toBe("PORTAL");
  });
});

describe("plan status display (billing enforcement enabled)", () => {
  it("drops the free-for-everyone notice", () => {
    const display = getPlanStatusDisplay(null, {
      now,
      enforcementEnabled: true,
    });
    expect(display.notice).toBeNull();
    expect(display.summary).toBe("各ベンダーの入門資格を利用できます。");
  });
});
