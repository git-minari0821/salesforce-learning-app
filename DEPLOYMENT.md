# 本番デプロイ手順

## 前提と禁止事項

- Node.js 22、Vercel、Supabase PostgreSQLを使用する。
- `DATABASE_URL`はアプリ実行用Pooler、`DIRECT_URL`はmigration用の直接接続を使う。
- buildでは`prisma generate`だけを実行する。migration、seed、`prisma db push`は実行しない。
- 本番migration、Vercel deploy、OAuth設定変更は担当者承認後に明示実行する。
- デプロイ前にSupabaseの復旧可能なバックアップ状態を確認する。

## 環境変数

| 変数 | 必須 | 用途・環境 | 秘密 | 未設定時 |
| --- | --- | --- | --- | --- |
| `DATABASE_URL` | 必須 | ローカル・本番のアプリDB。Supabase Pooler | はい | 起動・build時検証失敗 |
| `DIRECT_URL` | 必須 | ローカル・本番migrationの直接接続 | はい | Prisma CLI失敗 |
| `AUTH_SECRET` | 必須 | Auth.js署名鍵。32文字以上 | はい | 起動失敗 |
| `AUTH_TRUST_HOST` | 必須 | VercelのHost信頼。通常`true` | いいえ | 既定`true` |
| `AUTH_GOOGLE_ID` | 本番必須 | Google OAuth client ID | 準秘密 | Googleログイン不能 |
| `AUTH_GOOGLE_SECRET` | 本番必須 | Google OAuth client secret | はい | Googleログイン不能 |
| `NEXT_PUBLIC_APP_URL` | 必須 | 公開Origin。ローカルと本番 | いいえ（公開値） | client環境検証失敗 |
| `APP_TIMEZONE` | 必須 | 集計タイムゾーン。`Asia/Tokyo` | いいえ | 既定`Asia/Tokyo` |
| `ADMIN_EMAILS` | 必須 | ADMINへ昇格可能なGoogleメール一覧 | 個人情報 | ADMIN自動付与なし |
| `OPENAI_API_KEY` | AI利用時必須 | サーバー側AI呼び出し | はい | AI APIは503相当 |
| `OPENAI_MODEL` | AI利用時必須 | 利用モデル名 | いいえ | AI APIは503相当 |
| `OPENAI_INPUT_COST_PER_1M` | 任意 | 入力単価の管理表示 | いいえ | 費用非表示 |
| `OPENAI_OUTPUT_COST_PER_1M` | 任意 | 出力単価の管理表示 | いいえ | 費用非表示 |
| `OPENAI_CACHED_INPUT_COST_PER_1M` | 任意 | キャッシュ入力単価 | いいえ | 入力単価を代用 |
| `UPSTASH_REDIS_REST_URL` | Production必須 | 共有Rate Limit | 準秘密 | 未設定だとProduction buildが失敗 |
| `UPSTASH_REDIS_REST_TOKEN` | Production必須 | Upstash認証 | はい | 同上 |
| `SENTRY_DSN` | 任意 | 将来のエラー監視 | 準秘密 | アプリ内ログのみ |

`SENTRY_DSN`は設定予約であり、現リリースでは外部サービス連携が未実装である。`UPSTASH_*`はPhase A（2026-11-29）で共有Rate Limitとして接続済み。

## 初回デプロイ

1. Supabase本番プロジェクトを作成し、Poolerと直接接続URLを準備する。
2. Vercel Project Settingsへ上表の本番値を登録する。秘密値を`NEXT_PUBLIC_`にしない。
3. Google OAuthへ承認済みJavaScript生成元`https://<production-domain>`とリダイレクトURI`https://<production-domain>/api/auth/callback/google`を登録する。
4. `NEXT_PUBLIC_APP_URL=https://<production-domain>`を設定する。
5. ローカルまたは承認済みCIから`npm run prisma:deploy`を一度実行する。
6. 必要な初期データだけ、承認後に`npm run prisma:seed`を明示実行する。
7. Vercelへdeployし、下記スモークテストを行う。

## スモークテスト

- `/`、`/login`が200。
- Googleログイン後、資格・演習・履歴が表示される。
- ADMINだけ`/admin`が200、USERは拒否される。
- 問題回答、結果、CSV、AI機能を各1回確認する。
- Vercel Functionsログに秘密情報や本文が出ていない。
- Supabase接続数、OpenAI usage、5xxを確認する。

`vercel.json`は不要。Next.js標準検出、Node Runtime明示、`package.json`のNode/build設定で要件を満たす。
