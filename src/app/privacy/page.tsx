import type { Metadata } from "next";
import { LegalPage } from "@/components/marketing/legal-page";
import { APP_NAME, createPublicMetadata } from "@/lib/seo";
export const metadata: Metadata = createPublicMetadata({
  title: "プライバシーポリシー",
  description: `${APP_NAME}における個人情報、Cookie、アクセス解析情報の取扱いを説明します。`,
  path: "/privacy",
});
export default function PrivacyPage() {
  return (
    <LegalPage
      path="/privacy"
      title="プライバシーポリシー"
      lead={`${APP_NAME}（以下「本サービス」）で取得する情報と利用目的を説明するドラフトです。`}
      sections={[
        [
          "取得する情報",
          "氏名、メールアドレス、Google OAuth識別情報、学習履歴、回答、模試結果、操作ログ等を取得します。",
        ],
        [
          "利用目的",
          "認証、学習機能の提供、進捗分析、安全性向上、お問い合わせ対応に利用します。",
        ],
        [
          "決済情報",
          "正式提供後はStripeが決済情報を処理する予定です。本サービスはカード番号を保存しません。",
        ],
        [
          "Cookie",
          "認証状態の維持とセキュリティに必須Cookieを利用します。Google Analytics 4およびMicrosoft Clarityは、設定済みで利用者がAnalyticsを許可した場合に限り利用します。同意内容はブラウザのlocalStorageへ保存し、フッターからいつでも変更できます。",
        ],
        [
          "アクセス解析",
          "アクセス解析ではページ閲覧や匿名の操作イベントを送信します。氏名、メールアドレス、ユーザーID、問い合わせ本文、問題本文、決済識別子は送信しません。管理、アカウント、問い合わせ、決済関連画面ではClarityを読み込みません。",
        ],
        [
          "オプトアウト",
          "Cookie設定で「必須Cookieのみ」を選択するとアクセス解析を停止できます。設定変更後は、以降の解析スクリプト送信を行いません。",
        ],
        [
          "第三者提供・委託",
          "法令に基づく場合を除き、本人の同意なく目的外に第三者提供しません。",
        ],
        [
          "安全管理・保存期間",
          "アクセス制御等の措置を講じ、利用目的に必要な期間保存します。",
        ],
        [
          "開示等・お問い合わせ",
          "開示、訂正、削除等の請求窓口は正式販売開始前に確定します。",
        ],
        ["改定", "重要な変更はサービス上で告知します。"],
      ]}
    />
  );
}
