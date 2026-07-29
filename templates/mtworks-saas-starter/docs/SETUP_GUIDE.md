# セットアップガイド

## 1. GitHub

テンプレートを新しいPrivate repositoryへ複製し、履歴・秘密値・生成物が含まれないことを確認します。

## 2. Database

新規PostgreSQL projectを作成し、アプリ用pool接続を`DATABASE_URL`、migration用direct接続を`DIRECT_URL`へ設定します。

```bash
npm install
npm run prisma:generate
npm run prisma:migrate
```

本番では`prisma migrate deploy`を明示実行し、`db push`や`migrate reset`を使いません。

## 3. Google OAuth

DevelopmentとProductionのOrigin / callbackを別々に登録します。callbackは `/api/auth/callback/google` です。初回管理者候補を`ADMIN_EMAILS`へ設定できますが、作成後はDB roleを主情報とします。

## 4. OpenAI

サーバー環境だけにAPI keyとmodelを設定します。未設定時は安全に停止します。実装時は機能別rate limit、Zod出力検証、timeout、利用量記録を維持します。

## 5. Stripe Sandbox

Sandbox Product / monthly Priceを作成し、Checkout、Portal、Webhook URLを設定します。署名secretを登録し、テストイベントで同期と冪等性を確認します。`BILLING_ENFORCEMENT_ENABLED=false`のまま受入試験を行います。

## 6. Vercel

環境変数をDevelopment / Preview / Productionへ分離して登録し、build後に公開ページ、ログイン、管理保護、Webhookを確認します。

## 7. 品質確認

```bash
npm run format
npm run lint
npm run type-check
npm run test
npm run test:e2e
npm run build
npm run prisma:validate
npm audit
```
