import { PRO_PLAN_NAME } from "@/lib/brand";

export type UserPlan = "FREE" | "PRO";

export const BILLING_ENFORCEMENT_ENABLED = false;

/**
 * β公開中は Pro の購入導線を止める（Stripe は Sandbox のまま。課金制御とは別のフラグ）。
 * true に戻すと料金ページ・アカウントページの購入ボタンと Checkout API が再び有効になる。
 */
export const PRO_PURCHASE_AVAILABLE = false;
export const PRO_PURCHASE_UNAVAILABLE_LABEL = "Proプランは準備中";
export const PRO_PURCHASE_UNAVAILABLE_NOTE =
  "β公開中のため、現在はProプランのお申し込みを受け付けていません。";
export const PRO_MONTHLY_PRICE_YEN = 980;
export const PRO_PLAN = {
  name: PRO_PLAN_NAME,
  displayPriceYen: PRO_MONTHLY_PRICE_YEN,
  currency: "jpy",
  interval: "month",
} as const;

/**
 * 無料プランで使える資格（CLAUDE.md §8: ベンダーごとに入門資格を1つ）。
 * Salesforce は現行の料金表示どおり Administrator。Platform Foundations への切替は
 * 課金制御を有効化するときに料金ページと合わせて行う。
 */
export const FREE_PLAN_CERTIFICATION_SLUGS: readonly string[] = [
  "salesforce-certified-administrator",
  "aws-certified-cloud-practitioner",
  "microsoft-azure-fundamentals",
  "google-cloud-digital-leader",
  "outsystems-associate-developer-odc",
  // 国内資格の入門枠（2026-12-01 追加。問題の公開は別 PR）
  "ipa-it-passport",
  // 2026-12-01 追加（問題の公開は各資格の PR）
  "databricks-certified-data-engineer-associate",
  "cisco-ccna",
  "linuc-level1",
];

/** 料金ページ・アカウントページで無料枠の資格を案内するときの表示名 */
export const FREE_PLAN_CERTIFICATION_LABEL =
  "Salesforce Administrator・AWS Cloud Practitioner・Azure Fundamentals（AZ-900）・Google Cloud Digital Leader・OutSystems Associate Developer・ITパスポート・Databricks Data Engineer Associate・CCNA・LinuC レベル1";

export function isFreePlanCertification(slug: string) {
  return FREE_PLAN_CERTIFICATION_SLUGS.includes(slug);
}

export const planFeatures = {
  FREE: [
    "各ベンダーの入門資格（Salesforce Administrator・AWS Cloud Practitioner・AZ-900・Cloud Digital Leader・OutSystems Associate Developer）の通常演習・模試",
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
