# 運用・障害対応Runbook

共通初動は「時刻・URL・HTTP status・request ID」を記録し、Cookie、本文、メール、Secretは記録しません。DB破壊、Live課金、キー変更、履歴書換えが必要なら停止・エスカレーションします。

## Vercel

| 症状 | 最初に確認 | 主因 / 安全な対応 | 禁止・復旧確認 |
| --- | --- | --- | --- |
| Deploy / Build失敗 | Deployment Logs、commit、Node版 | 最初のエラーを修正しローカルbuild。Env不足は名前だけ確認 | 闇雲な再deploy禁止。READYとHTTP 200を確認 |
| Env不足 | Settings → Environment Variables、scope | `.env.example`と名前比較、追加後再deploy | 値をログへ表示しない |
| Production Deploymentなし | Deploymentsのtarget / domain | 正しいmain commitをProductionへ昇格 | Previewを誤って本番扱いしない |
| 重複Project | Project名、Git repo、domain、最新commit、Env名 | 正しいProjectを特定し、不要側のdomain・deployment有無を確認後にSettings → Delete Project | `salesforce-learning-app`と`hojokin-ai`は残す。判断不能なら削除しない |
| Env変更が反映されない | 変更時刻とDeployment作成時刻 | 新規Production deployを作成 | 既存Deploymentの再読み込みだけで直ると考えない |

重複Project削除前は、正しいProjectのProduction URL、Git repository、環境変数**名**、最新commit、domainを照合します。不要側に独自domainや本番データ参照がないことを確認し、Project名だけで判断しません。

## Supabase / Prisma

| 症状 | 最初に確認 | 主因 / 安全な対応 | 禁止・復旧確認 |
| --- | --- | --- | --- |
| `DATABASE_URL`失敗 | Supabase status、Connect、Pooler、SSL | runtime向けPoolerとpasswordを再確認 | URLを出力しない。HTTP 200とDB query確認 |
| `DIRECT_URL`失敗 | network IPv4/IPv6、接続方式 | migration環境で到達可能な接続を選択 | `db push`で回避しない |
| DB Pause / 接続上限 | Dashboard status、Observability | Resume、pool使用量、不要接続を確認 | 接続上限を無計画に固定しない |
| Prisma Client不整合 | buildの`prisma generate` | generate後にNode processを完全再起動 | schemaだけ変えて放置しない |
| migration失敗 | `migrate status`、SQL、`_prisma_migrations` | バックアップ確認後、原則forward fix | 手動SQL・resolveを推測で実行しない |

PoolerはVercelの一時接続、Directはmigration・管理用途が基本です。migration前後でUser、Question、Answer、Session等の主要件数を比較し、非破壊であることを確認します。

## Google OAuth

- 症状: `redirect_uri_mismatch`、ログインループ、Configuration error。
- 確認: Google CloudのClient、consent screen、origin、`/api/auth/callback/google`、Vercel env scope。
- 対応: URLを文字単位で一致させ、Secret変更後に再deploy。
- 禁止: Client Secretを画面共有やIssueへ貼る。
- 復旧: 未認証→Google→callback→dashboard、USER/ADMIN境界を確認。

## OpenAI

- API key未設定: AIだけ503相当で停止し、正式解説・学習機能を維持。
- 残高不足・429・timeout: Status、Project Limits、usage、modelを確認。再送回数を制限し途中結果を保持。
- 利用量急増: API呼出回数、token、rate limit、二重送信を確認し、必要ならProject上限で停止。
- モデル変更: Structured Outputs、Zod、品質、費用をmock→最小実APIの順で確認。
- 漏洩: keyを即失効し、新keyをVercelへ登録して再deploy。ログ・Git履歴・usageを調査。

## Stripe Sandbox

| 症状 | 確認順 | 安全な対応 |
| --- | --- | --- |
| Checkoutが開かない | Sandbox、Price ID、金額、URL、Vercel logs | test keyと月額JPY Priceを再確認 |
| Webhook 400 | Stripe delivery、署名Secret、raw body | endpointごとの`whsec_***`を再設定・再deploy |
| Webhook 500 / 未着 | event type、Runtime logs、DB event状態 | 原因修正後にDashboardから安全に再送 |
| Stripeと画面が違う | 最新`customer.subscription.updated`、DB同期時刻 | Webhook 200とDBのstatus / period / cancel flagを照合 |
| 解約予定が出ない | `cancel_at_period_end`、`current_period_end` | Portal操作後のupdated eventとDB booleanを確認 |
| Portalが開かない | Customer作成、Portal有効化、return URL | Sandbox Portal設定を確認 |
| 二重契約 | Stripe Customerのsubscriptions、ローカルACTIVE | 新規Checkoutを止め、所有者と状態を調査 |
| Price変更 | 新Price、env、金額検証 | 新Priceを作成し再deploy。既存契約への影響を別途設計 |

Live切替、返金、実課金、Webhook Secretローテーションは高リスクとして承認後に行います。

## GitHub / Secret事故

1. 対象key・password・OAuth Secretを提供元で失効します。
2. 新値をVercelへ登録して再deployします。
3. Git、CI、Vercel logs、Issue、チャットへの露出範囲を調査します。
4. 必要な場合だけ履歴除去を計画し、force push前に関係者へエスカレーションします。
5. OpenAI usage、Stripe events、DB監査、OAuth利用履歴を確認します。

`.env`を単に削除するだけではGit履歴から消えません。古いSecretは文書や事故報告にも再掲しません。
# 問い合わせ運用

1. `/admin/inquiries`でNEWを確認し、担当者と優先度を設定する。
2. IN_PROGRESSへ変更し、返信文ドラフトを対応履歴へ保存する。
3. 外部メール送信は未実装のため、承認済みの運用手段へ手動コピーする。
4. WAITING_FOR_USER、RESOLVED、CLOSED、SPAMを使い分け、物理削除しない。
5. 本文・メールアドレスを通常ログ、issue、チャットへ複製しない。
# Analytics / SEO運用

- Analyticsが送信されない: 同意、Enabled、Environment、正規Origin、ID形式を順に確認
- Previewで送信される: Preview環境変数を`false/disabled`へ戻して再デプロイ
- Cookie設定を初期化: ブラウザのサイトデータから`analytics-consent`を削除
- sitemap障害: DB障害時も静的URLを返す。資格詳細不足はDB復旧後に再確認
- OGP不具合: `/opengraph-image`のHTTP 200、1200×630、SNSキャッシュを確認
- Search Console: 公開直後1週間は毎日、安定後は週次確認
