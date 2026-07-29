# MTWorks SaaS Starter

Next.js App Router、TypeScript、Prisma、Auth.js、Stripe Sandbox、AI usage tracking を組み合わせた汎用スターターです。業務固有データを含まず、新しいサービスごとに安全に置換できる境界を用意しています。

## 主な機能

- Google OAuth と DB ロール（USER / ADMIN）
- 公開ページ、認証後ページ、管理ページ
- Stripe Checkout / Customer Portal / Webhook の Sandbox 基盤
- Free / Pro 判定（課金制御は既定で無効）
- サーバー専用 AI クライアント例、Zod 検証、利用量記録
- loading / empty / error / 404 / access denied
- Vitest / Playwright / Prisma / Vercel 対応

## 最短セットアップ

```bash
npm install
copy .env.example .env
npm run prisma:generate
npm run prisma:migrate
npm run dev
```

環境変数が未設定でも公開ページは安全な案内を表示し、buildできます。認証後ページや外部連携は設定完了後のみ利用してください。

## 新サービスで最初に変更する場所

1. `APP_NAME` と公開URL
2. `src/app/page.tsx`、色、文言、ロゴ、OGP
3. Google OAuth callback
4. Stripe Sandbox の Product / Price / Webhook
5. `prisma/schema.prisma` に業務モデルを追加
6. 法務ページのTODOを専門家確認のうえ確定

## セキュリティ

秘密値はサーバー側だけで読み込みます。`.env` をコミットせず、所有者検証、サーバー再認可、Webhook署名検証とevent ID冪等性を維持してください。カード情報は保存しません。

## デプロイ

Vercelへ環境変数を登録し、DB migrationはbuildと分離して `prisma migrate deploy` を明示実行します。詳しくは [セットアップガイド](docs/SETUP_GUIDE.md) と [運用Runbook](docs/OPERATIONS_RUNBOOK.md) を参照してください。
