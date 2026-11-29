# 環境変数リファレンス

基準: `.env.example`、`src/lib/env.ts`、`src/lib/stripe-config.ts`（2026-07-29確認）。現在の実装が参照する24項目だけを掲載しています。

## 設定原則

- ローカルの実値は`.env.local`へ保存し、Gitへ追加しません。
- 値に空白、`#`、URLクエリ、カンマが含まれる場合はダブルクォートを推奨します。前後空白を値へ混入させません。
- VercelはProject → Settings → Environment VariablesでProduction／Preview／Developmentを分けます。
- Vercelの値変更後は**新しいDeploymentが必要**です。既存Deploymentの環境は変わりません。
- SandboxとLive、ProductionとPreviewの接続先を混在させません。
- `NEXT_PUBLIC_`付き変数はブラウザbundleへ入ります。Secretには絶対に付けません。

## 一覧

分類は`Secret`、`Sensitive推奨`、`非秘密`です。「Public」は`NEXT_PUBLIC_`利用可否を示します。

| 変数名 | サービス・用途 | 形式・取得場所 | Local / Vercel | 分類 / Public | 必須 | 変更後・未設定時 |
| --- | --- | --- | --- | --- | --- | --- |
| `DATABASE_URL` | Supabase runtime DB | `postgresql://***`。Supabase ConnectのPooler | `.env.local` / P・Pr・D | Secret / 禁止 | 必須 | 再起動・再deploy。未設定は起動不可 |
| `DIRECT_URL` | Prisma migration | `postgresql://***`。ConnectのDirectまたはmigration向け接続 | 同上 | Secret / 禁止 | 必須 | Prisma CLIを再実行。未設定はmigration不可 |
| `AUTH_SECRET` | Auth.js署名・暗号 | 32文字以上のランダム値。安全な生成ツール | 同上 | Secret / 禁止 | 必須 | 全セッションへ影響するため計画的に再deploy |
| `AUTH_TRUST_HOST` | Auth.js Host信頼 | `true` / `false` | 同上 | 非秘密 / 禁止 | 実質必須 | 通常Vercelは`true`。誤値で認証失敗 |
| `AUTH_GOOGLE_ID` | Google OAuth Client ID | Google Cloud Console → Credentials | 同上 | Sensitive推奨 / 禁止 | Google利用時必須 | 再deploy。未設定はGoogleログイン不可 |
| `AUTH_GOOGLE_SECRET` | Google OAuth Secret | 同上 | 同上 | Secret / 禁止 | Google利用時必須 | 再deploy。漏洩時はローテーション |
| `ADMIN_EMAILS` | 初期管理者候補 | カンマ区切り。個人情報を含む | 同上 | Sensitive推奨 / 禁止 | 運用上必要 | 初回付与用途。既存DBロールを上書きしない |
| `NEXT_PUBLIC_APP_URL` | 公開Origin | `http://localhost:3000`または`https://<domain>` | `.env.local` / P・Pr・D | 非秘密 / **可能** | 必須 | build・再deploy。未設定はclient検証失敗 |
| `APP_TIMEZONE` | 日次集計 | IANA timezone。現在`Asia/Tokyo` | 同上 | 非秘密 / 禁止 | 任意（既定あり） | 再起動。誤値で集計日がずれる |
| `OPENAI_API_KEY` | OpenAI Responses API | OpenAI PlatformのProject API key | 同上 | Secret / 禁止 | AI利用時必須 | 再deploy。未設定はAI機能のみ停止 |
| `OPENAI_MODEL` | 利用モデル | OpenAIで利用可能なモデルID | 同上 | 非秘密 / 禁止 | AI利用時必須 | 再deploy。誤値はAI API失敗 |
| `OPENAI_INPUT_COST_PER_1M` | 費用推定 | 100万token単価、0以上 | 同上 | 非秘密 / 禁止 | 任意 | 未設定はドル推定を表示しない |
| `OPENAI_OUTPUT_COST_PER_1M` | 費用推定 | 同上 | 同上 | 非秘密 / 禁止 | 任意 | 同上 |
| `OPENAI_CACHED_INPUT_COST_PER_1M` | cached入力費用 | 同上 | 同上 | 非秘密 / 禁止 | 任意 | 未設定は入力単価を代用 |
| `UPSTASH_REDIS_REST_URL` | 共有Rate Limit | Upstash ConsoleのREST URL | 同上 | Sensitive推奨 / 禁止 | Production必須 | 未設定だとProduction buildが失敗。Local/Previewはメモリ制限 |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash認証 | Upstash Console | 同上 | Secret / 禁止 | Production必須 | 同上 |
| `SENTRY_DSN` | 監視予約 | Sentry Project Settings | 同上 | Sensitive推奨 / 禁止 | 現在任意 | 現実装は未接続 |
| `STRIPE_SECRET_KEY` | Stripe Sandbox API | `sk_test_***`。Developers → API keys | 同上 | Secret / 禁止 | Sandbox利用時必須 | 再deploy。Live keyはコードが拒否 |
| `STRIPE_WEBHOOK_SECRET` | Webhook署名 | `whsec_***`。Webhook destination | 同上 | Secret / 禁止 | Sandbox利用時必須 | 更新後再deploy。旧署名は400 |
| `STRIPE_PRO_MONTHLY_PRICE_ID` | Pro月額Price | `price_***`。Product → Price | 同上 | Sensitive推奨 / 禁止 | Sandbox利用時必須 | 再deploy。金額不一致はCheckout拒否 |
| `STRIPE_CHECKOUT_SUCCESS_URL` | Checkout成功後 | `https://<domain>/account?checkout=success` | 同上 | 非秘密 / 禁止 | Sandbox利用時必須 | 再deploy。成功URLだけで契約確定しない |
| `STRIPE_CHECKOUT_CANCEL_URL` | Checkout取消後 | `https://<domain>/pricing?checkout=cancel` | 同上 | 非秘密 / 禁止 | Sandbox利用時必須 | 再deploy |
| `STRIPE_CUSTOMER_PORTAL_RETURN_URL` | Portal戻り先 | `https://<domain>/account` | 同上 | 非秘密 / 禁止 | Sandbox利用時必須 | 再deploy |
| `BILLING_ENFORCEMENT_ENABLED` | 課金制御 | 現在は必ず`false` | 同上 | 非秘密 / 禁止 | 必須 | 現実装は`false`のみ。既存機能制限なし |

P=Production、Pr=Preview、D=Development。Secret 8項目、Sensitive推奨5項目、非秘密11項目です。`NEXT_PUBLIC_`で公開可能なのは`NEXT_PUBLIC_APP_URL`だけです。

## 環境ごとの差

| 環境 | DB・OAuth・Stripe | URL |
| --- | --- | --- |
| Development | 開発専用値。Sandboxのみ | `http://localhost:3000` |
| Preview | Production DBを安易に共有しない。Preview専用OAuth callbackを検討 | Vercel Preview URL |
| Production | 本番DB。現在StripeはSandboxのまま | `https://salesforce-learning-app.vercel.app` |

新規サービス開始時は、URL、DB、OAuth client、Stripe Product/Price/Webhookを必ず作り分けます。
# v1.15.0 Analytics / SEO環境変数

| 変数 | 用途 | Secret | 環境 | 未設定時 |
| --- | --- | --- | --- | --- |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | GA4 Measurement ID (`G-...`) | No | Production推奨 | GA4を読み込まない |
| `NEXT_PUBLIC_CLARITY_PROJECT_ID` | Microsoft Clarity Project ID | No | Production推奨 | Clarityを読み込まない |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | Search Console meta verification | No | Production | verification metaを出さない |
| `NEXT_PUBLIC_ANALYTICS_ENABLED` | Analytics全体の明示スイッチ | No | 全環境 | `false` |
| `NEXT_PUBLIC_ANALYTICS_ENVIRONMENT` | `disabled/development/preview/production` | No | 全環境 | `disabled` |
| `NEXT_PUBLIC_APP_URL` | canonical、sitemap、正規Origin判定 | No | 全環境 | schema検証失敗（必須） |

`NEXT_PUBLIC_`値はブラウザbundleへ公開されるため、Secretや個人情報を設定してはいけません。値変更後はVercel再デプロイが必要です。Previewは原則`NEXT_PUBLIC_ANALYTICS_ENABLED=false`とします。
