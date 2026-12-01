import type { Metadata } from "next";
import { LegalPage } from "@/components/marketing/legal-page";
import { APP_NAME, createPublicMetadata } from "@/lib/seo";
export const metadata: Metadata = createPublicMetadata({
  title: "特定商取引法に基づく表記",
  description: `${APP_NAME}の正式販売開始前に確認・確定する販売条件を掲載しています。`,
  path: "/legal",
});
export default function CommerceLawPage() {
  return (
    <LegalPage
      path="/legal"
      title="特定商取引法に基づく表記"
      lead={`${APP_NAME}の販売条件について、販売開始前の構造確認用ページです。未確定情報を架空の内容で補完していません。`}
      sections={[
        ["役務の名称", `${APP_NAME}（IT資格学習サービス）`],
        ["販売事業者・運営責任者", "正式販売開始前に掲載します。"],
        ["所在地・電話番号・メールアドレス", "正式販売開始前に掲載します。"],
        [
          "販売価格",
          "Proプラン 月額980円（税込予定）。正式価格は販売開始前に確定します。",
        ],
        ["追加料金", "インターネット接続料金等は利用者の負担です。"],
        [
          "支払方法・支払時期",
          "Stripeによるクレジットカード決済、月次自動更新を予定しています。",
        ],
        [
          "サービス提供時期",
          "決済完了後に利用開始できる設計を予定しています。",
        ],
        [
          "解約・返金",
          "解約方法、適用時期、返金条件は正式販売開始前に掲載します。",
        ],
        ["動作環境", "対応ブラウザ等は正式販売開始前に掲載します。"],
      ]}
    />
  );
}
