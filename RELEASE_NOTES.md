# Release Notes

## Salesforce Learning Platform v1.13.0

問い合わせ受付・管理、問題フィードバックの所有者確認、無料β版申込、運用サマリー、正式公開前チェックリストを追加しました。StripeはSandbox、課金制御は無効です。外部メール送信とStripe Liveは含みません。

## Salesforce Learning Platform v1.12.0

Stripe Sandbox専用の月額Proサブスクリプション基盤を追加しました。Checkout、
Webhookによる契約状態同期、Customer Portal、料金・アカウント・管理者向け契約確認画面に
対応しています。本番Stripeや実カードは使用せず、実課金は発生しません。
`BILLING_ENFORCEMENT_ENABLED=false`を維持しているため、契約状態による学習機能の制限は
まだ有効化していません。

## Salesforce Learning Platform v1.11.1

LPと料金ページに表示するサービス規模を、本番DBの公開状態から動的に集計するよう
改善しました。現在の公開実績は21資格・2,040問・模試対応21資格です。資格カードは
過剰な固定高を再導入せず、主要セクションの位置とCTAを揃えました。DBスキーマ、
問題、回答、公開状態、認証、課金制御には変更ありません。

## Salesforce Learning Platform v1.11.0

CRM Analytics and Einstein Discovery ConsultantとPlatform Strategy Designerを追加しました。各資格60問をコード検証・一次AIレビュー・独立最終AIレビュー・重複検査後に固定IDで公開し、公式試験仕様に沿う模試へ対応します。

## Salesforce Learning Platform v1.10.2

v1.10.1で資格カード内部の位置を揃えるために導入した過剰な固定高さを撤去し、
カードを自然高のコンパクトな構造へ修正しました。概要カードには学習判断に
必要な情報だけを残し、前提資格、試験形式、Release、公式リンクはアクセシブルな
「試験情報」ダイアログで確認できます。4つの学習CTAと模試導線は維持しています。

## Salesforce Learning Platform v1.10.1

資格ポータルのカード内部を固定セクションへ整理し、資格名や説明文の長さに
左右されず、問題数、詳細、学習進捗、公式リンク、4つの学習CTAが同じ位置に
並ぶよう改善しました。上部ナビゲーションでは重複していた「模試」を削除し、
各資格カードから対象資格の模試へ進む導線と `/mock-exams` の直接アクセスは
維持しています。

## Salesforce Learning Platform v1.10.0

資格ポータルのカード構造と学習導線を整理し、Marketing Cloud Engagement
Administrator、Specialist、Developerを追加しました。3資格はいずれも
公式試験構成に沿った60問のオリジナル問題、通常演習、復習、不正解演習、
模試に対応します。生成問題はコード検証、一次AIレビュー、独立最終レビュー、
重複検査を通過した固定IDだけを公開し、操作を監査ログへ記録しています。

## Salesforce Learning Platform v1.8.1

LPでは資格・料金・お問い合わせを案内するシンプルなマーケティングナビゲーションを表示し、学習画面では従来の学習ナビゲーションを維持しました。すべてのヘッダーからサービス名をクリックしてLPへ戻れます。LPの主要CTAは、未ログイン時は認証導線、ログイン済みではダッシュボードへ案内します。

## Salesforce Learning Platform v1.8.0

商用化準備として、公開ランディングページ、Free/Pro料金比較、FAQ、決済モック、アカウントの契約情報モック、法務ページのドラフト、共通フッターを追加しました。

Proは月額980円、AI質問はFree月3回・Pro月50回の仮仕様です。Stripe接続、実課金、アクセス制限、メール送信は実装していません。`BILLING_ENFORCEMENT_ENABLED`はfalseで、既存ユーザーは従来どおり全機能を利用できます。法務文書と事業者情報は正式販売前に専門家確認が必要です。

## Salesforce Learning Platform v1.7.0

Agentforce Specialistを新たに公開しました。120問のオリジナル問題はSpring '26の公式試験構成に沿い、生成・コード検証・独立AIレビュー・重複検査を通過した問題だけを監査ログ付きで公開しています。60問・105分・合格基準72%の模試も既存Questionプールから開始でき、模試開始時にAI APIは呼び出しません。

資格ポータルでは、廃止済みAI Associate、複合認定であるApplication/System Architect、選択式試験ではないTechnical Architectを非表示にしました。データは削除していません。API予算の20%を維持するため、今回の生成はAgentforce Specialistまでとし、残りのPhase37資格は次回以降の課題です。

## Salesforce Learning Platform v1.6.0

Consultant 4資格を公開しました。Sales Cloud、Service Cloud、Experience Cloud、
Field Serviceはいずれも120問の共通Questionプールを通常演習・復習・模試で利用します。
60問模試は公式ガイドの試験時間・合格基準・カテゴリ比率を反映し、開始時にAI APIを
呼び出しません。

問題はすべてオリジナル学習コンテンツです。試験ダンプ、公式問題の転載、Beta / Pilot、
Retired機能、Classic専用機能を前提とする問題は公開対象外です。

## Salesforce Learning Platform v1.4.0

Phase34では、学習セッションの選択肢ランダム化と2資格の追加を行いました。

- Salesforce Certified Platform Foundations：公開120問、模試40問・70分・合格基準62%
- Salesforce Certified Platform Administrator II：公開120問、模試60問・105分・合格基準65%
- 選択肢順はセッションごとにDBへ固定し、更新・中断再開・履歴でも再現
- SINGLE / MULTIPLEともChoice IDでサーバー採点し、表示順から正解情報を推測できない構造
- AI生成問題はコード検証、初期AIレビュー、独立最終AIレビューを通過した問題だけを公開
- 試験ダンプ、流出問題、公式問題の転載は行わず、オリジナルの学習問題として提供

## Salesforce Learning Platform v1.3.1

Phase33では学習カレンダーだけを改善し、GitHub Contribution風の一覧性と、日付を直感的に把握できるカレンダー表現を両立しました。

- 月曜始まりの曜日・日付・週開始日表示
- 今日の青いRingと今日の簡易統計
- 0問、1〜5問、6〜15問、16〜30問、30問以上の凡例
- PCのHover／Focus、モバイルのTapによる学習詳細
- 学習なしTooltipと模試受験日アイコン
- DB、Prisma、API、URL、認証、採点・模試ロジックの変更なし

## Salesforce Learning Platform v1.3.0

Phase32では、毎日開きたくなる学習体験を目指してダッシュボードの情報設計と視覚表現を刷新しました。

- 今日の目標、残数、達成率、学習時間、正答率、連続学習を最上部へ集約
- 円形の試験Readyスコアと定着・学習中・要復習・未学習の割合表示
- 次に取り組むカテゴリを1枚のフォーカスカードとして表示
- 資格切替式のカテゴリ表、状態Badge、クリック演習導線
- 数字を表示しないContribution形式カレンダーと日別詳細
- 苦手カテゴリTOP 3、最近の学習履歴5件
- DB migration、API・URL・採点ロジックの変更なし

## Salesforce Learning Platform v1.2.0

- ダッシュボード最上部に今日の目標と学習継続状況を集約
- 資格タブで切り替えるカテゴリ別ヒートマップと試験Readyスコア
- GitHub Contribution風の学習カレンダーと日別詳細ダイアログ
- 資格カードから5つの学習モードへ直接アクセス
- 既存データを変更しない非破壊の表示・集計改善

## Phase 23 (local, publication pending)

- Added resumable, budget-limited question generation for Administrator,
  Platform App Builder, and Platform Developer I.
- Added separate structured generation and strict AI quality-review stages.
- Stored 290 passing candidates as DRAFT only; human review and publication
  remain pending.
- Added App Builder and Developer I mock-exam settings and an ADMIN-only
  generation progress page.

## Phase 12

### 実装済み

- Phase 11ユーザー・権限管理の事後設計書
- Platform App Builder / Platform Developer Iの資格・カテゴリseed定義
- 資格別の模試設定と問題の模試対象管理
- 模試開始、途中保存、見直し、タイマー、自動提出、結果、誤答復習
- 所有者検証、提出前正解非開示、サーバー採点、楽観ロック

### 公開前確認事項

- Phase 12 migrationは承認後に接続中DBへ適用済み
- 新資格の試験時間・問題数・合格基準は未確認のため、seed時点では模試無効
- OpenAI API、Vercel実デプロイ、本番設定変更はPhase 12では実行しない

## 初回MVP（Phase 0–10）

### 実装済み

- Google OAuth、USER/ADMIN認可、管理CRUD
- 単一・複数選択演習、完全一致判定、結果、履歴、統計
- お気に入り、未回答・誤答・お気に入り復習
- CSVテンプレート、検証、インポート、エクスポート
- 管理者向けAI問題案生成、DRAFTレビュー
- 受験者向けAI補助解説、ストリーミング、安全なMarkdown
- レスポンシブUI、Error/Empty/Loading/Toast、監査用テスト

### 既知の制約

- AI Rate LimitはVercelインスタンス間で共有されない。OpenAI Project Limitsを併用する。
- `UPSTASH_*`と`SENTRY_DSN`は予約済みだが連携未実装。
- Google OAuthの同意画面は外部サービスのため自動E2E対象外。
- seedは既存のseed問題に回答がある本番DBでは再実行できない場合がある。
- npm auditのModerate 6件は上流依存で、安全な非破壊修正がない。

### 未実装

- CSV/OCR以外の一括取込拡張
- 分散Rate Limit、Sentry連携
- 自動バックアップのアプリ側管理

### 本番前確認

- Vercel/Supabase/Google OAuth/OpenAIの本番値を担当者が設定する。
- バックアップ確認後、`prisma migrate deploy`を明示実行する。
- Googleログイン、ADMIN付与、演習、管理、CSV、AIを本番でスモーク確認する。
- 実デプロイと本番migrationは今回のPhase10では未実行。
# Phase24（未リリース）

- Phase23候補を資格別・最大30問単位で確認する管理者レビュー画面を追加
- 手動レビュー4分類、類似・重複・形式・旧機能警告、公開前プレビューを追加
- 公開前プレビューは読み取り専用で、問題の公開状態や模試対象状態を変更しない
- npm audit 10件の到達可能性と非major修正候補を`SECURITY.md`へ記録
# Phase25（未リリース）

- Phase23候補290問へ独立した最終AI品質レビューを追加
- 12観点・5段階判定、コード検証、意味的重複検査を追加
- 40問の独立サンプル監査と、重大懸念問題だけの安全側降格を追加
- API回数・token・予算見積りと中断再開状態を専用テーブルへ保存
- Phase23レビュー画面でPhase25判定と監査結果を確認可能
- 問題の公開状態、検証日時、模試対象状態は変更していない
# Phase26（未リリース）

- 3資格の不足34問をカテゴリ・難易度不足に合わせて生成
- 生成時AIレビューと独立最終AIレビューを実施
- Phase26で27問をDRAFT保存し、26問を公開候補として選定
- Developer Iは公開候補120問へ到達
- Administratorは118問、App Builderは114問で追加補充が必要
- 公開・検証日時・模試対象状態は変更していない
# Phase26.5（未リリース）

- Administratorを4問生成・2問採用し、公開後予定120問へ到達
- App Builderを6問生成・6問採用し、公開後予定120問へ到達
- Developer Iは追加生成せず公開後予定120問を維持
- 3資格すべて公開候補を含めて120問へ到達
- 新規8問はDRAFT・未検証・未レビュー・模試対象外のまま保持
## Phase27

- 3資格の最終レビュー合格問題を各120問公開
- Administrator / Platform App Builder / Platform Developer Iの60問模試を有効化
- 公開操作の問題単位監査情報を追加
- Next.js、Auth.js、fast-uriのセキュリティ更新
- Prisma 7.9.0は新規advisory検出のため7.8.0を維持
## Phase28

- 資格一覧と模試一覧をSalesforce資格ポータルとして全面刷新
- Associate / Administrator / Developer / Architect / Consultant /
  Marketing / AI / Data / Designerのカテゴリ表示
- 予定資格をComing Soonとして追加
- 資格名検索、カテゴリフィルター、統一カード、学習進捗表示を追加
## v1.0.0（2026-07-24）

- Salesforce 3資格を各120問公開
- 通常演習、履歴、復習、お気に入り、AI補助解説
- 5種類の模試、学習推薦、準備度、模試履歴比較
- 資格更新メタデータ、問題報告、管理者監査
- モバイル優先レスポンシブ、権限・所有者検証

既知の制約: 準備度は合格を保証しません。資格情報・問題は公式リリース更新時の再確認が必要です。
## v1.1.1（2026-07-24）

- 不正解問題だけを次周回へ送る「正解するまで復習」
- 未学習・要復習・学習中・定着の自動判定
- 正答率・回答数・定着数を示すカテゴリヒートマップ
- 直近12週間の学習カレンダー、最長連続学習日数
- 今日の回答・正解・推定学習時間と日次目標設定
- 復習履歴・中断再開を追加
# Salesforce Learning Platform v1.5.0

Developer資格ポータルを拡張し、Platform Developer IIとJavaScript Developerの通常演習・復習・模試に対応します。資格カードには難易度、推奨学習時間、前提資格、公式試験情報を追加しました。
# Salesforce Learning Platform v1.9.0

## Phase39

- Architect系4資格と公式Exam Guide準拠カテゴリを追加
- 公開問題300問、模試対象300問を追加
- 全問題でコード検証、独立AIレビュー、重複検査を実施
- API推定費用20.00 USD。21 USD上限を守るためIAMは60問へ安全縮小
- 既存資格・既存問題・回答・履歴・模試データは変更なし
# Salesforce Learning Platform v1.15.0

正式公開前のAnalytics・Cookie同意・SEO・OGP・検索最適化基盤を追加しました。計測IDが未設定でもエラーにならず、localhostとPreviewではアクセス解析を送信しません。

## 主な変更

- Cookie同意と設定変更
- GA4 / Microsoft Clarity対応コード
- Production正規Origin限定、同意前Scriptなし
- Metadata、canonical、sitemap、robots、OGP、manifest
- FAQ、パンくず、構造化データ
- 公開資格詳細のSEO対応
- 管理者向け設定ステータス
- Privacy / Cookie / 運用ガイド

## 維持事項

- Stripe Sandboxのみ
- `BILLING_ENFORCEMENT_ENABLED=false`
- 実課金なし
- 外部Analyticsサービスのアカウント作成・ID設定なし
- DB migrationなし
