# サービス構成

## 現行構成

```mermaid
flowchart LR
  U["User Browser"]
  GH["GitHub Private Repository"]
  V["Vercel Deployment"]
  N["Next.js on Vercel"]
  A["Auth.js"]
  G["Google OAuth"]
  P["Prisma"]
  DB["Supabase PostgreSQL"]
  O["OpenAI Responses API"]
  C["Stripe Hosted Checkout"]
  W["Stripe Webhook"]
  CP["Stripe Customer Portal"]

  GH -->|"push / Production build"| V
  V --> N
  U -->|"login"| N
  N --> A
  A <-->|"OAuth callback"| G
  U -->|"qualification learning"| N
  N -->|"answer and history"| P
  P <--> DB
  N -->|"AI question, server side only"| O
  U -->|"start Pro"| N
  N -->|"create Checkout Session"| C
  C -->|"Hosted UI"| U
  C -->|"signed events"| W
  W -->|"signature verification and idempotent sync"| N
  N -->|"subscription state"| P
  U -->|"billing management"| N
  N -->|"create Portal Session"| CP
  CP --> U
```

## 重要な境界

- OpenAI、Stripe、DB、OAuthのSecret Keyはブラウザへ渡しません。
- カード番号・CVC・支払方法詳細はStripe Hosted UIで処理し、アプリDBへ保存しません。
- Checkoutのsuccess URLは契約確定の根拠ではありません。署名検証済みWebhookを正とします。
- Stripe event IDを一意保存し、再送を冪等処理します。
- `/account`はStripeへ直接問い合わせず、Webhookで同期したDB状態を表示します。
- Auth.jsの認証後も、Route Handler・Serviceで所有者とロールを再確認します。
- 現在はStripe Sandbox専用で、`BILLING_ENFORCEMENT_ENABLED=false`です。契約状態で既存学習機能を制限しません。
- GitHubはPrivate、Vercelは`prisma generate`を含むbuildを行います。migrationはbuildで自動実行しません。

## MTWorks共通 / 固有

| MTWorks共通 | Salesforce Learning Platform固有 |
| --- | --- |
| Private GitHub、Vercel、Secret管理、非破壊migration、監視・rollback方針 | Production URL、資格学習機能、Google callback、Stripe Pro Product/Price、Webhook URL、管理者設定 |
