# Analytics Guide

## 方針

GA4とMicrosoft Clarityは、次の条件をすべて満たす場合だけ読み込みます。

1. 利用者が「Analyticsを許可」を選択
2. `NEXT_PUBLIC_ANALYTICS_ENABLED=true`
3. `NEXT_PUBLIC_ANALYTICS_ENVIRONMENT=production`
4. 現在のOriginが`NEXT_PUBLIC_APP_URL`と一致
5. 対応する計測IDが有効な形式で設定済み

localhost、Vercel Preview、ID未設定時は安全なno-opです。問い合わせ、管理、アカウント、決済関連画面ではClarityを読み込みません。

## GA4登録手順

1. Google AnalyticsでPropertyとWeb Data Streamを作成する。
2. Measurement IDを取得する。
3. Vercel Productionへ`NEXT_PUBLIC_GA_MEASUREMENT_ID=G-...`を設定する。
4. `NEXT_PUBLIC_ANALYTICS_ENABLED=true`と`NEXT_PUBLIC_ANALYTICS_ENVIRONMENT=production`を設定する。
5. Productionを再デプロイする。
6. Cookie同意後だけNetworkに`googletagmanager.com`が現れることを確認する。

実際のProperty作成・登録はPhase46/47では行いません。

## Clarity登録手順

1. Microsoft ClarityでProjectを作成する。
2. Project IDを取得する。
3. Vercel Productionへ`NEXT_PUBLIC_CLARITY_PROJECT_ID`を設定する。
4. Productionを再デプロイする。
5. 公開ページで同意後のみ読み込まれることを確認する。
6. `/admin`、`/account`、`/contact`、`/checkout`では読み込まれないことを確認する。

ユーザーID、氏名、メールアドレスをClarityへ設定しません。

## Cookie同意

- 保存先: ブラウザのlocalStorage
- Key: `salesforce-learning.analytics-consent`
- Version: `1`
- 保存内容: 選択、仕様バージョン、選択日時
- 選択肢: 必須Cookieのみ / Analyticsを許可
- 再設定: 全ページのフッター「Cookie設定」

## イベント

認証: `sign_up`, `login`, `logout`

学習: `view_certification`, `start_practice`, `finish_practice`,
`start_mock_exam`, `finish_mock_exam`, `review_incorrect`, `toggle_favorite`

課金: `view_pricing`, `purchase_click`, `open_customer_portal`

運用: `beta_apply`, `contact_submit`, `question_feedback_submit`

許可パラメータは`certification_slug`, `practice_mode`, `question_count`,
`result_bucket`, `source_page`だけです。氏名、メール、User ID、問題・回答・問い合わせ本文、Stripe IDは送信禁止です。

## 公開後の監視頻度

- 公開直後1週間: 毎日、Console、GA4 Realtime、Clarity maskingを確認
- 2〜4週間: 週2回、異常な流入・離脱・エラーを確認
- 安定後: 週1回、月次で同意仕様とイベント棚卸し
