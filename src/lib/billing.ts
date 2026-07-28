export type UserPlan = "FREE" | "PRO";

export const BILLING_ENFORCEMENT_ENABLED = false;
export const PRO_MONTHLY_PRICE_YEN = 980;
export const PRO_PLAN = {
  name: "Salesforce Learning Platform Pro",
  displayPriceYen: PRO_MONTHLY_PRICE_YEN,
  currency: "jpy",
  interval: "month",
} as const;
export const AI_LIMITS: Record<UserPlan, number> = { FREE: 3, PRO: 50 };

export const planFeatures = {
  FREE: [
    "Administratorの通常演習・模試",
    "復習・学習履歴",
    "ヒートマップ・学習カレンダー",
    "試験Readyスコア",
    "AIへの追加質問 月3回（提供予定）",
  ],
  PRO: [
    "公開中の全資格・全問題",
    "全資格の通常演習・模試",
    "正解するまで復習・弱点集中",
    "学習分析・カレンダー・Readyスコア",
    "AIへの追加質問 月50回（提供予定）",
    "問題フィードバック",
    "今後追加されるPro機能",
  ],
} as const;

export function getMockPlan(role?: string | null): UserPlan {
  return role === "ADMIN" ? "PRO" : "FREE";
}

export function getAiUsageSummary(plan: UserPlan, used = 0) {
  const limit = AI_LIMITS[plan];
  return { used, limit, remaining: Math.max(0, limit - used) };
}
