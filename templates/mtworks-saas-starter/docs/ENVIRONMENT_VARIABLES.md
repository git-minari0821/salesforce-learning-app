# 環境変数

秘密値に`NEXT_PUBLIC_`を付けないでください。変更後は再デプロイが必要です。

| 変数                                                     | 用途                  | Sensitive | 環境     | 未設定時      |
| -------------------------------------------------------- | --------------------- | --------: | -------- | ------------- |
| DATABASE_URL                                             | アプリ用pool接続      |       Yes | 全環境   | DB機能停止    |
| DIRECT_URL                                               | migration用direct接続 |       Yes | 全環境   | migration停止 |
| AUTH_SECRET                                              | session署名           |       Yes | 全環境   | 認証停止      |
| AUTH_GOOGLE_ID / AUTH_GOOGLE_SECRET                      | Google OAuth          |       Yes | 全環境   | ログイン案内  |
| AUTH_TRUST_HOST                                          | Auth host trust       |        No | 全環境   | default true  |
| ADMIN_EMAILS                                             | 初回管理者候補        | Sensitive | 全環境   | USER作成      |
| NEXT_PUBLIC_APP_URL                                      | 公開URL               |        No | 全環境   | localhost     |
| APP_NAME / APP_TIMEZONE                                  | 表示名・時刻          |        No | 全環境   | 安全な既定値  |
| OPENAI_API_KEY / OPENAI_MODEL                            | AIサーバー連携        |       Yes | 利用環境 | AI停止        |
| OPENAI_INPUT_COST_PER_1M / OPENAI_OUTPUT_COST_PER_1M     | 費用推定              |        No | 任意     | 費用非表示    |
| STRIPE_SECRET_KEY / STRIPE_WEBHOOK_SECRET                | Sandbox連携           |       Yes | 利用環境 | Billing停止   |
| STRIPE_PRO_MONTHLY_PRICE_ID                              | Price                 | Sensitive | 利用環境 | Checkout停止  |
| STRIPE_CHECKOUT_SUCCESS_URL / STRIPE_CHECKOUT_CANCEL_URL | Checkout戻り先        |        No | 利用環境 | Checkout停止  |
| STRIPE_CUSTOMER_PORTAL_RETURN_URL                        | Portal戻り先          |        No | 利用環境 | Portal停止    |
| PRO_PLAN_NAME / PRO_PLAN_DISPLAY_PRICE_JPY               | 表示設定              |        No | 全環境   | 既定値        |
| BILLING_ENFORCEMENT_ENABLED                              | 課金制御              |        No | 全環境   | false         |

値は各provider dashboardまたは作成したDatabase projectから取得します。秘密値をログやissueへ貼らないでください。
