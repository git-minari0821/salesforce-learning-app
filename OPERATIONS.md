# 運用手順

## 日次・週次確認

- Vercelの5xx、Function timeout、DB接続エラーを確認する。
- Supabaseの接続数、容量、バックアップ状態を確認する。
- OpenAI usageと管理画面のトークン集計を確認する。本文はログへ保存しない。
- 公開問題の出典・`verifiedAt`が古いものをレビューする。

## 問題データ運用

- 手入力・AI生成・CSV取込は管理画面でレビューする。
- AI生成は必ずDRAFTで保存し、公式資料確認後にPUBLISHEDへ変更する。
- CSV取込前にプレビューし、重要な一括更新はATOMICモードを使う。
- 問題バックアップは管理画面のCSVエクスポートを利用し、アクセス制限された保管先へ保存する。

## DBバックアップ

- Supabaseの契約プランで利用可能な自動バックアップ/PITRと保持期間を運用開始前に確認する。
- migration前に復旧点または論理バックアップを確認する。
- 復旧後はmigration履歴、User/Question/Answer/AiTutorUsage件数、外部キー、主要導線を確認する。

## seed

seedは資格・カテゴリをupsertするが、`sourceNote=phase-1-seed`の問題を削除して再作成する。再実行で件数は増えない一方、該当問題に回答履歴があると外部キー制約で失敗するため、本番では初回投入時だけ明示実行する。

## Rate Limit

Rate LimitはUpstash Redis（`UPSTASH_*`）で全インスタンス共有する。Vercel Productionでは未設定だとbuildが失敗する。Local/Previewはプロセスメモリへフォールバックする。費用上限はOpenAI側Project Limitsも併用する。DB死活は`GET /api/health`とVercel Cron（毎日）で確認する（RUNBOOK.md「Supabase 自動pause」）。
# Stripe sandbox billing

Phase42の課金基盤はStripeテストモード専用です。`BILLING_ENFORCEMENT_ENABLED=false`
の間は、契約状態にかかわらず既存機能を制限しません。

運用開始前にStripe DashboardのテストモードでCustomer Portalを有効化し、支払方法更新、
請求履歴、期間終了時の解約を許可します。Webhook URLは
`https://salesforce-learning-app.vercel.app/api/stripe/webhook` とし、次のイベントを登録します。

- `checkout.session.completed`
- `customer.subscription.created`
- `customer.subscription.updated`
- `customer.subscription.deleted`
- `invoice.paid`
- `invoice.payment_failed`

秘密値は `.env.local` とVercelのPreview／Production環境変数へ直接登録し、文書、Git、
ログには保存しません。必要な変数名は `.env.example` を参照してください。
