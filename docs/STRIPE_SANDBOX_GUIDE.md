# Stripe Sandbox 月額課金ガイド

Salesforce Learning Platformで実際に採用したSandbox構成です。実値、カード番号、Customer ID、Subscription IDは記録しません。公式の[Testing](https://docs.stripe.com/testing)、[Webhooks](https://docs.stripe.com/webhooks)、[Customer Portal](https://docs.stripe.com/customer-management/integrate-customer-portal)も併読してください。

## 1. SandboxとProduct

1. Stripe Dashboardのアカウント切替からSandboxを作成・選択します。
2. Brandingのビジネス名を確認します。**新規サービス開始時に変更**します。
3. Productを作成し、定額・月額・JPYのPriceを追加します。
4. Price ID（`price_***`）を`STRIPE_PRO_MONTHLY_PRICE_ID`へ設定します。
5. 金額を変えるときは既存Priceを直接書き換えず、新しいPriceを作成して環境変数を切り替えます。

現行アプリは月額980円のSandbox Priceだけを許可し、Live modeや金額不一致を拒否します。

## 2. Hosted Checkout

- アプリの「Proを始める」からサーバー側でCheckout Sessionを作成します。
- 構築済みのStripe Hosted Checkoutを使用し、カード情報をアプリへ渡しません。
- 成功URL: `https://salesforce-learning-app.vercel.app/account?checkout=success`
- 取消URL: `https://salesforce-learning-app.vercel.app/pricing?checkout=cancel`
- success URLへの到達だけで契約をACTIVEにしません。Webhook同期完了後のDBを表示します。
- 同一利用者の有効契約を確認し、二重契約を防ぎます。

## 3. Webhook

Dashboard → Developers → Webhooksで送信先を作成します。

- 対象: お客様のアカウント
- URL: `https://salesforce-learning-app.vercel.app/api/stripe/webhook`
- API Version: アプリのStripe SDKと互換なDashboard選択値
- 送信先名: サービスと環境が分かる名前
- 署名Secret: `whsec_***`を`STRIPE_WEBHOOK_SECRET`へSensitive設定

対象イベントは6件です。

1. `checkout.session.completed`
2. `customer.subscription.created`
3. `customer.subscription.updated`
4. `customer.subscription.deleted`
5. `invoice.paid`
6. `invoice.payment_failed`

raw bodyと`Stripe-Signature`を検証し、event IDをDBで一意管理します。VercelへSecretを登録後は再デプロイします。

## 4. Customer Portal

DashboardのCustomer Portal設定で次を確認します。

- 請求書履歴: ON
- 決済手段更新: ON
- 解約: ON
- 解約時期: 請求期間終了時
- 解約理由収集: ON
- プラン切替: OFF
- 数量変更: OFF
- 戻り先: `https://salesforce-learning-app.vercel.app/account`

期間終了時解約でも契約状態は終了日までACTIVEです。DBの`cancelAtPeriodEnd=true`を基に「解約予定」「利用終了予定日」を表示し、取り消し後は`false`へ戻します。

## 5. 手動テスト

- [ ] Stripe公式Testingページからテスト用Payment Methodを確認する
- [ ] CheckoutがSandboxで開く
- [ ] 成功後、Webhook配信履歴がHTTP 200
- [ ] `/account`でPRO / ACTIVE / 次回更新日を確認
- [ ] Customer Portalが開く
- [ ] 支払方法更新・請求履歴が表示される
- [ ] 期間終了時解約で`customer.subscription.updated`が届く
- [ ] `/account`に解約予定・終了予定日が表示される
- [ ] 解約取り消しで通常の次回更新日へ戻る
- [ ] ログやDBにカード情報がない

カード番号はリポジトリへ固定せず、常にStripe公式Testingページを参照します。

## 6. Live移行時

現在はSandboxのみです。Live移行は別の高リスク作業として承認を取ります。

- Live側でProduct、Price、Webhook、Customer Portalを新規設定します。
- TestとLiveのkey・Price ID・Webhook Secretを混在させません。
- 実カードでSandboxを試さず、Live公開前に法務・返金・税務・問い合わせ導線を確認します。
- 現コードは`sk_test_***`と`BILLING_ENFORCEMENT_ENABLED=false`だけを許可するため、そのままLive化できません。
