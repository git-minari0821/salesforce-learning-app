import { PRO_PLAN_NAME } from "@/lib/brand";

export type UserPlan = "FREE" | "PRO";

export const BILLING_ENFORCEMENT_ENABLED = false;
export const PRO_MONTHLY_PRICE_YEN = 980;
export const PRO_PLAN = {
  name: PRO_PLAN_NAME,
  displayPriceYen: PRO_MONTHLY_PRICE_YEN,
  currency: "jpy",
  interval: "month",
} as const;

export const planFeatures = {
  FREE: [
    "Administratorの通常演習・模試",
    "復習・学習履歴",
    "ヒートマップ・学習カレンダー",
    "試験Readyスコア",
  ],
  PRO: [
    "公開中の全資格・全問題",
    "全資格の通常演習・模試",
    "正解するまで復習・弱点集中",
    "学習分析・カレンダー・Readyスコア",
    "問題フィードバック",
    "今後追加されるPro機能",
  ],
} as const;

export function getMockPlan(role?: string | null): UserPlan {
  return role === "ADMIN" ? "PRO" : "FREE";
}
