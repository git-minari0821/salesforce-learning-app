import type { Metadata } from "next";
import { LegalPage } from "@/components/marketing/legal-page";
import { APP_NAME, createPublicMetadata } from "@/lib/seo";
export const metadata: Metadata = createPublicMetadata({
  title: "利用規約",
  description: `${APP_NAME}の利用条件、禁止事項、免責事項を定める利用規約です。`,
  path: "/terms",
});
export default function TermsPage() {
  return (
    <LegalPage
      path="/terms"
      title="利用規約"
      lead={`${APP_NAME}の利用条件を定めるドラフトです。`}
      sections={[
        [
          "サービス内容",
          `本サービス（${APP_NAME}）はSalesforce・AWS・Azure・Google Cloud・OutSystemsなどのIT資格学習を支援する非公式サービスです。各資格の提供元とは関係ありません。`,
        ],
        [
          "アカウント",
          "利用者は登録情報を適切に管理し、第三者へアカウントを譲渡しないものとします。",
        ],
        [
          "禁止事項",
          "不正アクセス、コンテンツの無断転載、試験ダンプの投稿、サービス運営を妨げる行為を禁止します。",
        ],
        [
          "AI生成コンテンツ",
          "一部コンテンツにはAI生成が含まれます。レビューを実施しますが、最新の公式資料も確認してください。",
        ],
        [
          "正確性・合格非保証",
          "教材の完全性、特定試験への合格を保証しません。",
        ],
        [
          "有料プラン・解約・返金",
          "料金、更新、解約、返金条件は正式販売開始前に確定し、本ページと特商法表記で案内します。",
        ],
        [
          "知的財産",
          "サービス上のオリジナル教材、UI、文章等の権利は運営者または正当な権利者に帰属します。",
        ],
        [
          "変更・停止・免責",
          "保守、障害、法令対応等によりサービスを変更または停止する場合があります。",
        ],
        [
          "準拠法",
          "日本法を準拠法とし、正式販売開始前に管轄裁判所を明示します。",
        ],
      ]}
    />
  );
}
