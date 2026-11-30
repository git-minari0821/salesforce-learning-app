import type { BillingSubscriptionStatus } from "@/generated/prisma/enums";
import {
  BILLING_ENFORCEMENT_ENABLED,
  PRO_MONTHLY_PRICE_YEN,
} from "@/lib/billing";
import { getSubscriptionPeriodDisplay } from "@/lib/billing-subscription-display";

/**
 * アカウントページと料金ページで共通に使う「現在のプラン」の表示。
 *
 * 以前はアカウントページが「FREE」と契約状態「CANCELED」を並べ、解約済みでも
 * ¥980 と過去の「次回更新日」を出し、その横で「課金制御は無効で全機能無料」と説明していた。
 * ここで1つのプラン名と、矛盾しない補足だけを組み立てる。
 */

export type PlanSubscriptionSnapshot = {
  status: BillingSubscriptionStatus;
  cancelAtPeriodEnd: boolean;
  currentPeriodEnd: Date | null;
} | null;

export type PlanStatusRow = { label: string; value: string };

export type PlanStatusDisplay = {
  /** 画面に大きく出すプラン名（1つだけ） */
  planLabel: "Free" | "Pro";
  /** プラン名の下に添える一文 */
  summary: string;
  /** 課金制御が無効な間の共通のお知らせ（アカウント・料金ページで同じ文言） */
  notice: string | null;
  /** 補足の行（該当するものだけ） */
  rows: PlanStatusRow[];
  /** 解約予定などの注意書き */
  guidance: string | null;
  /** 料金ページ・アカウントページのボタン */
  action: "CHECKOUT" | "PORTAL";
};

/** Stripe カスタマーポータルで管理できる（＝新規申込ではなく管理を案内する）状態 */
const MANAGEABLE: readonly BillingSubscriptionStatus[] = [
  "ACTIVE",
  "TRIALING",
  "PAST_DUE",
  "UNPAID",
  "PAUSED",
];

const STATUS_LABEL: Record<BillingSubscriptionStatus, string> = {
  ACTIVE: "契約中",
  TRIALING: "トライアル中",
  PAST_DUE: "支払い確認中",
  UNPAID: "未払い",
  PAUSED: "一時停止中",
  INCOMPLETE: "申込手続き未完了",
  INCOMPLETE_EXPIRED: "申込手続き期限切れ",
  CANCELED: "解約済み",
};

export const BILLING_DISABLED_NOTICE =
  "正式提供前のため課金制御は無効です。プランに関係なく、公開中の全資格・全機能を無料でご利用いただけます。Proのお申し込みはテスト環境（Stripeサンドボックス）で、実際の請求は発生しません。";

export function formatPlanDate(value: Date) {
  return new Intl.DateTimeFormat("ja-JP", {
    dateStyle: "medium",
    timeZone: "Asia/Tokyo",
  }).format(value);
}

export function getPlanStatusDisplay(
  subscription: PlanSubscriptionSnapshot,
  {
    now = new Date(),
    enforcementEnabled = BILLING_ENFORCEMENT_ENABLED,
  }: { now?: Date; enforcementEnabled?: boolean } = {},
): PlanStatusDisplay {
  const status = subscription?.status ?? null;
  const pro = status === "ACTIVE" || status === "TRIALING";
  const action = status && MANAGEABLE.includes(status) ? "PORTAL" : "CHECKOUT";
  const notice = enforcementEnabled ? null : BILLING_DISABLED_NOTICE;
  const periodEnd = subscription?.currentPeriodEnd ?? null;
  const periodInFuture = Boolean(periodEnd && periodEnd > now);
  const rows: PlanStatusRow[] = [];
  let guidance: string | null = null;

  if (status === "ACTIVE" || status === "TRIALING") {
    rows.push({ label: "契約状態", value: STATUS_LABEL[status] });
    rows.push({
      label: "月額料金",
      value: enforcementEnabled
        ? `¥${PRO_MONTHLY_PRICE_YEN.toLocaleString("ja-JP")}（税込）`
        : `¥${PRO_MONTHLY_PRICE_YEN.toLocaleString("ja-JP")}（テスト環境のため請求なし）`,
    });
    // 過去日を「次回更新日」として出さない（Webhook 未反映などで古い日付が残ることがある）
    if (periodEnd && periodInFuture) {
      const period = getSubscriptionPeriodDisplay(
        subscription?.cancelAtPeriodEnd ?? false,
      );
      rows.push({
        label: period.dateLabel,
        value: `${formatPlanDate(periodEnd)}${period.dateSuffix}`,
      });
      guidance = period.guidance;
    }
  } else if (status) {
    // Free だが過去にテスト契約がある。プラン名は Free のまま、履歴として1行だけ出す。
    const value =
      status === "CANCELED" && periodEnd && !periodInFuture
        ? `${STATUS_LABEL[status]}（${formatPlanDate(periodEnd)} 終了）`
        : STATUS_LABEL[status];
    rows.push({ label: "Pro のテスト契約", value });
  }

  const summary = enforcementEnabled
    ? pro
      ? "公開中の全資格・全機能を利用できます。"
      : "各ベンダーの入門資格を利用できます。"
    : pro
      ? "Pro のテスト契約中です（請求は発生しません）。"
      : "正式提供前のため、全資格・全機能を無料で利用中です。";

  return {
    planLabel: pro ? "Pro" : "Free",
    summary,
    notice,
    rows,
    guidance,
    action,
  };
}
