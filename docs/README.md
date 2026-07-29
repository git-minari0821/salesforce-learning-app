# MTWorks 開発・運用ドキュメント

このディレクトリは、Salesforce Learning Platformで実際に採用した構成を基に、MTWorksの今後の個人開発でも再利用できる形へ整理した入口です。秘密情報の**実値は一切記録しません**。

## ドキュメント一覧

| 文書 | 目的 | 読むタイミング |
| --- | --- | --- |
| [SETUP_GUIDE.md](SETUP_GUIDE.md) | 新規Webサービスを0から公開する順序 | 初回構築、新しいサービス開始時 |
| [ENVIRONMENT_VARIABLES.md](ENVIRONMENT_VARIABLES.md) | 環境変数24項目の取得元・設定先・機密区分 | ローカル構築、Vercel設定、キー変更時 |
| [OPERATIONS_RUNBOOK.md](OPERATIONS_RUNBOOK.md) | 障害の切り分けと安全な復旧 | 5xx、認証、DB、AI、Stripe障害時 |
| [SERVICE_ARCHITECTURE.md](SERVICE_ARCHITECTURE.md) | 現行サービスの構成とデータフロー | 設計確認、引き継ぎ、セキュリティレビュー |
| [STRIPE_SANDBOX_GUIDE.md](STRIPE_SANDBOX_GUIDE.md) | Stripe Sandbox月額課金の再現手順 | Sandbox構築、Checkout・Webhook検証時 |
| [NEW_SERVICE_CHECKLIST.md](NEW_SERVICE_CHECKLIST.md) | 新サービス公開時の漏れ防止 | 企画開始からリリース後監視まで |

## 読む順番

### 初回構築

1. [SERVICE_ARCHITECTURE.md](SERVICE_ARCHITECTURE.md)
2. [SETUP_GUIDE.md](SETUP_GUIDE.md)
3. [ENVIRONMENT_VARIABLES.md](ENVIRONMENT_VARIABLES.md)
4. [STRIPE_SANDBOX_GUIDE.md](STRIPE_SANDBOX_GUIDE.md)
5. [NEW_SERVICE_CHECKLIST.md](NEW_SERVICE_CHECKLIST.md)

### 障害時

1. [OPERATIONS_RUNBOOK.md](OPERATIONS_RUNBOOK.md)
2. 既存の[../RUNBOOK.md](../RUNBOOK.md)
3. セキュリティ事故は[../SECURITY.md](../SECURITY.md)
4. DB・日常運用は[../OPERATIONS.md](../OPERATIONS.md)

### 本番公開前

1. [NEW_SERVICE_CHECKLIST.md](NEW_SERVICE_CHECKLIST.md)
2. [ENVIRONMENT_VARIABLES.md](ENVIRONMENT_VARIABLES.md)
3. [SETUP_GUIDE.md](SETUP_GUIDE.md#11-production-deploy)
4. 既存の[../DEPLOYMENT.md](../DEPLOYMENT.md)

## 共通設定と固有設定

- **MTWorks共通**: Private GitHub、Vercelの環境分離、Secret管理、非破壊migration、リリース手順、障害初動。
- **サービス固有**: URL、OAuth callback、Supabase接続先、Stripe Product/Price/Webhook、管理者、機能フラグ。
- 「**新規サービス開始時に変更**」と記載した値は流用せず、サービスごとに新しく確認します。

## 秘密情報のルール

- 文書、Issue、Commit、ログ、チャットへ実値を貼りません。
- 例は`sk_test_***`、`whsec_***`、`price_***`、`postgresql://***`のように伏せます。
- `.env`と`.env.local`はGit管理しません。テンプレートは`.env.example`だけです。
- `NEXT_PUBLIC_`はブラウザへ公開されます。Secret Keyには絶対に付けません。
# Phase45追加ドキュメント

- [PRODUCTION_LAUNCH_CHECKLIST.md](PRODUCTION_LAUNCH_CHECKLIST.md)：法務、課金、運用、β版、バックアップを含む正式公開前チェックリスト
# v1.15.0 公開計測・SEOドキュメント

- [Analytics Guide](ANALYTICS_GUIDE.md)
- [SEO Guide](SEO_GUIDE.md)
- [Search Console Guide](SEARCH_CONSOLE_GUIDE.md)
- [Environment Variables](ENVIRONMENT_VARIABLES.md)
