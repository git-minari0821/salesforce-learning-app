# Webサービス構築ガイド

MTWorksで新しいNext.jsサービスを0から公開する標準順序です。値・画面名はサービス提供者の更新で変わるため、作業時に公式ドキュメントも確認します。

## 1. ローカルプロジェクト

- 役割: 実装・テスト・migration作成。
- Node.js 22、Git、GitHub CLI、Vercel CLIを準備します。
- `npm install`、`.env.example`から`.env.local`を作り、Secretは手入力します。
- 完了: format、lint、type-check、unit、E2E、buildが成功。
- ミス: `.env`をstageする、Node版を揃えない、生成物をcommitする。

## 2. GitHub Privateリポジトリ

- GitHub → New repository → Private。**新規サービス開始時に変更**する名前を決めます。
- Secret scanning、branch保護、Dependabotの要否を確認します。
- `.gitignore`で`.env*`、`.next`、`node_modules`、ログ、test-resultsを除外します。
- 完了: `git ls-files`に秘密ファイルがなく、mainへ初回pushできる。

## 3. Vercel連携

- Add New → Project →対象Private repositoryをImportします。
- Framework PresetはNext.js、Nodeは`package.json`の`engines`へ合わせます。
- Project名、Git repository、Production domainを記録します。
- Production／Preview／Developmentの環境変数を分け、SecretはSensitive推奨です。
- 設定変更後は再デプロイします。
- ミス: 同じrepositoryから重複Projectを作る、誤Projectへ環境変数を登録する。

## 4. Supabase PostgreSQL

- New projectでリージョン、DB password、バックアップ要件を決めます。
- Dashboard上部のConnectからruntime向けPoolerとmigration向け接続を取得します。
- `DATABASE_URL`はVercel runtime向けPooler、`DIRECT_URL`はPrisma CLI向けです。
- SecretとしてLocalとVercelへ登録します。Project IDやURL実値を文書へ貼りません。
- Supabase公式の[接続方式](https://supabase.com/docs/guides/database/connecting-to-postgres)を確認します。
- 完了: `npx prisma validate`と`npx prisma migrate status`。

## 5. Prisma

- `prisma/schema.prisma`、`prisma.config.ts`、`src/lib/db.ts`を設定します。
- buildは`prisma generate`だけにし、migrationを自動実行しません。
- 開発: `prisma migrate dev`、本番: 承認後の`prisma migrate deploy`。
- `prisma db push`を本番手順にしません。非破壊SQLと件数前後比較を確認します。
- 完了: generate、validate、migrate status、build。

## 6. Google OAuth

- Google Cloud Console → APIs & Services → CredentialsでWeb clientを作成します。
- Client ID / Secretを`AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET`へ設定します。
- JavaScript originとcallbackを環境ごとに登録します。
- callback: `https://<domain>/api/auth/callback/google`
- OAuth consent screen、test users、公開状態を確認します。
- Secret変更後はVercel再デプロイ。`redirect_uri_mismatch`はURL完全一致を確認します。

## 7. OpenAI

- OpenAI Platformでサービス専用ProjectとAPI keyを作成します。
- `ANTHROPIC_API_KEY`はSecret、`ANTHROPIC_MODEL`はserver-only設定です（問題生成パイプライン用）。
- Project Limits、usage、費用単価を確認し、キーや生成全文を通常ログへ出しません。
- 未設定時も非AI機能が継続するようにします。
- 完了: mockテスト後、承認された最小1回だけ実API確認。

## 8. Stripe Sandbox

- [STRIPE_SANDBOX_GUIDE.md](STRIPE_SANDBOX_GUIDE.md)に従います。
- Product、Price、Hosted Checkout、Webhook、Customer PortalをSandbox内で作成します。
- Secret / Price / URL 7項目をLocalとVercelへ登録します。
- 現行サービスは`BILLING_ENFORCEMENT_ENABLED=false`です。
- 完了: Checkout、Webhook 200、Portal、解約予約・取消。

## 9. Vercel環境変数

- Project → Settings → Environment Variables。
- [ENVIRONMENT_VARIABLES.md](ENVIRONMENT_VARIABLES.md)を基に、必要環境へscopeします。
- Production DBやSecretをPreviewへ無条件共有しません。
- 値の登録後に再デプロイし、Environment Variables不足がないかbuildログで確認します。

## 10. Migration

1. migration SQLに`DROP`、`TRUNCATE`、意図しない`DELETE`がないことを確認。
2. 既存主要テーブルの件数を読み取り記録。
3. `npx prisma migrate status`。
4. 承認後に`npx prisma migrate deploy`。
5. 件数、外部キー、index、アプリ主要導線を再確認。

## 11. Production Deploy

- 全テスト成功、秘密情報スキャン0件、migration最新を確認します。
- GitHub mainへpushし、VercelのProduction buildを確認します。
- 手動deployする場合も、正しいProject・commit・target=productionを再確認します。
- build時にmigration・seedを実行しません。

## 12. スモークテスト

- `/`、`/login`、主要公開ページが200。
- Googleログイン、USER、ADMIN境界。
- DB読み書き、所有者分離、回答保存。
- AI機能は必要な場合だけ最小確認。
- Console Error 0、Vercel Runtime Error / 500が0。
- 375 / 768 / 1280pxで横スクロールなし。

## 13. Stripe手動テスト

SandboxでCheckout、Webhook、account表示、Portal、期間終了時解約、取消を確認します。実カード・Live keyは使用しません。

## 14. 本番公開前チェック

- [ ] `NEW_SERVICE_CHECKLIST.md`完了
- [ ] Google OAuth production origin / callback
- [ ] Production用DBとmigration
- [ ] Vercel環境変数と再deploy
- [ ] バックアップ・rollback手順
- [ ] 利用規約、プライバシー、問い合わせ
- [ ] Secret実値0件
- [ ] 監視、予算上限、障害連絡先
# Analytics / SEOのローカル確認

Analytics用環境変数は未設定のままで正常動作します。ローカルでは`NEXT_PUBLIC_ANALYTICS_ENABLED=false`、`NEXT_PUBLIC_ANALYTICS_ENVIRONMENT=disabled`を使用し、実データを送信しません。`/sitemap.xml`、`/robots.txt`、`/manifest.webmanifest`、`/opengraph-image`はローカルでも表示確認できます。
