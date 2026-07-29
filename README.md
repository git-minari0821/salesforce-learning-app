# Salesforce Learning Platform 仕様書一式

## v1.12.0 Phase42

Stripe Sandbox専用の月額Proサブスクリプション基盤を実装しました。Checkout、
Webhook、Customer Portal、契約状態表示、管理者向け契約確認画面に対応しています。
本番Stripe・実カード・実課金は使用せず、`BILLING_ENFORCEMENT_ENABLED=false`のため、
既存ユーザーは引き続き全学習機能を利用できます。

## v1.11.1 Phase41.1

LPと料金ページの公開資格数・公開問題数・模試対応資格数を、本番DBの公開状態から
30分キャッシュで動的集計するようにしました。集計失敗時は直近確認済みの
`21資格 / 2,040問 / 模試対応21資格` を表示します。資格カードは自然高を維持しつつ、
資格名・日本語名・説明の表示領域を揃え、主要情報とCTAの位置を整列しました。

## Phase42 Stripeサンドボックス運用

月額980円のProプランについて、Stripe Checkout、Customer Portal、署名検証済みWebhook、
契約状態表示、管理者向け契約確認画面を実装しました。テスト環境専用であり、
`BILLING_ENFORCEMENT_ENABLED=false`のため契約有無による学習機能制限はありません。
秘密環境変数が未設定の場合、Stripe APIだけが安全に停止します。Productionでは
Stripe Sandbox設定済みで、実カード・本番Stripe・実課金は使用しません。

## v1.11.0 Phase41

CRM Analytics and Einstein Discovery ConsultantとPlatform Strategy Designerを追加し、各60問の演習・復習・模試に対応しました。

## v1.10.2 Phase40.2

資格カードの過剰な固定height・min-height・Grid行を撤去し、自然高のflex構造へ
戻しました。概要カードは資格名、説明、問題数、模試対応、難易度、推奨学習時間、
進捗、CTAに絞り、その他の試験詳細はネイティブdialogの「試験情報」で表示します。
DB・API・問題・回答・模試ロジックに変更はありません。

## v1.10.1 Phase40.1

資格カードを固定セクション構造へ変更し、同一行カードの学習進捗・公式情報・
CTA位置を統一しました。学習用ヘッダーから重複する模試ナビゲーションを削除し、
資格カードから選択資格の模試へ進む導線と `/mock-exams` 直接アクセスは維持しています。
DB・Prisma・学習データ・問題データの変更はありません。

## v1.10.0 Phase40

資格ポータルを均一カードと「演習・復習・不正解・模試」の4導線へ改善し、
Marketing Cloud Engagement Administrator / Specialist / Developerを公開しました。
各資格は公式Exam Guideのカテゴリ比率に沿った60問と模試設定を持ちます。
問題生成・レビュー時だけOpenAI APIを使用し、演習・復習・模試開始時には
OpenAI APIを呼び出しません。

## v1.8.1 Phase38.1

LP専用ヘッダーと学習用ヘッダーを分離し、認証状態に応じたCTAとサービス名からLPへ戻る導線を追加しました。DB・API・認証方式・権限ロジックに変更はありません。

## v1.8.0 Phase38

商用化準備用のUIモックとして、公開LP、Free/Pro料金比較、決済準備画面、契約情報、AI利用枠表示、利用規約・プライバシー・特商法・問い合わせページを追加しました。StripeやOpenAI APIは呼び出さず、課金・アクセス制限は無効です。既存ユーザーは引き続き全資格と全機能を利用できます。

## v1.7.0 Phase37

Salesforce Certified Agentforce Specialist を追加し、公式カテゴリ比率に沿った120問を公開しました。通常演習・復習・弱点学習・60問模試（105分、合格基準72%）に対応します。AI Associate、Application Architect、System Architect、Technical Architectは、現行の試験提供形態に合わせて利用者向け資格一覧・検索・APIから非表示にしました。既存資格・問題・回答・履歴は変更していません。

Phase37はAPI残高の20%を維持する安全条件に従い、Agentforce Specialistのみ完了しました。Platform Data Architect以降はマスタと再開可能な実装のみ準備し、問題生成は未着手です。

## v1.6.0 Consultant資格

Sales Cloud Consultant、Service Cloud Consultant、Experience Cloud Consultant、
Field Service Consultantを追加しました。各資格は120問の公開問題、通常演習、未回答、
復習、弱点学習、60問模試に対応します。問題は公式Exam Guideのカテゴリ比率へ最大剰余法で
配分し、コード検証と独立AIレビューの両方に合格した候補だけを公開しています。

## v1.4.0

Phase34でSalesforce Certified Platform FoundationsとSalesforce Certified Platform Administrator IIを追加しました。通常演習・復習・模試では選択肢順をセッションごとにランダム化し、再読み込み・中断再開・履歴では同じ順序を維持します。

## v1.3.1

Salesforce Administrator、Platform App Builder、Platform Developer Iを各120問収録し、通常演習、復習、学習分析、60問模試を提供します。問題はAI支援と多段階レビューで作成したオリジナル教材で、試験ダンプ・公式問題の転載ではありません。

反復学習では、不正解だけを次の周回へ引き継ぎ、全問を一度以上正解するまで継続できます。定着状態、カテゴリヒートマップ、Asia/Tokyo基準の学習カレンダー、日次目標は既存の回答・模試・セッションから算出します。学習時間は開始・終了時刻に基づく推定値です。

試験Readyスコアは資格ごとに、正答率50%・定着率30%・公開問題の学習カバレッジ20%を加重して0〜100で算出します。90%以上を「試験Ready」、80〜89%を「あと少し」、79%以下を「学習推奨」と表示します。これは合格を保証する値ではなく、学習計画の目安です。

ダッシュボードは今日の目標、円形の試験Readyスコア、次に学ぶカテゴリ、資格切替式のカテゴリ表、Contribution形式の学習カレンダー、苦手TOP 3、直近5件の履歴を一画面にまとめています。既存の学習・採点データを表示に再利用し、Phase32ではDB・API・URL・学習ロジックを変更していません。

学習カレンダーは月曜始まりの週表示で、曜日、日付、週の開始日、今日の強調、5段階の回答数凡例を表示します。PCではHoverまたはキーボードFocus、スマートフォンではTapで日別詳細を確認できます。Phase33も表示変更のみで、DB・API・集計ロジックは変更していません。

本サービスはSalesforce非公式の学習支援サービスであり、Salesforce, Inc.との提携・承認関係はありません。試験要項や製品仕様は変更されるため、最終確認にはSalesforce公式情報を利用してください。

今後は資格追加、更新差分レビュー、推薦精度、アクセシビリティ、運用分析を継続的に改善します。

## Phase 12追加機能

- Salesforce認定 Platform App Builder / Platform Developer Iを資格マスタへ追加
- 資格別の試験設定・カテゴリ比率を管理画面で編集
- 通常演習と分離した模試（固定問題順、途中保存、見直し、サーバータイマー、サーバー採点）
- AI問題案生成、CSV、問題管理、学習分析の複数資格対応を維持

試験時間・問題数・合格基準など未確認の値は推測せず、管理者が確認後に設定して模試を有効化します。Phase 12のDB変更はbuild時に適用せず、承認後に`prisma migrate deploy`を明示実行します。

## 1. このリポジトリの目的

Salesforce認定資格の学習を支援するWebアプリケーションを、Codexが設計意図を理解したうえで段階的に実装できるようにするための仕様書一式です。

初期リリースでは「Salesforce 認定アドミニストレーター」を対象とし、以下を提供します。

- 分野別問題演習
- ランダム問題演習
- 単一選択・複数選択
- 回答の正誤判定
- 問題・選択肢ごとの解説
- 学習履歴
- 間違えた問題の復習
- お気に入り
- 管理者による問題管理
- AIによる追加解説

## 2. ドキュメント一覧

開発環境、外部サービス設定、環境変数、障害対応を横断して確認する場合は、
[docs/README.md](docs/README.md)を入口にしてください。MTWorksの新規サービスへ
再利用できる手順と、Salesforce Learning Platform固有設定を分けて整理しています。

| ファイル                   | 内容                             |
| -------------------------- | -------------------------------- |
| `01_REQUIREMENTS.md`       | 要件定義書                       |
| `02_BASIC_DESIGN.md`       | 基本設計書                       |
| `03_SCREEN_SPEC.md`        | 画面仕様書                       |
| `04_DATABASE_DESIGN.md`    | DB設計書                         |
| `05_API_SPEC.md`           | API仕様書                        |
| `06_DETAILED_DESIGN.md`    | 詳細設計書                       |
| `07_AI_SPEC.md`            | AI機能仕様書                     |
| `08_SECURITY_TEST.md`      | セキュリティ・非機能・テスト仕様 |
| `09_TASKS.md`              | Codex実装タスク                  |
| `10_CODEX_INSTRUCTIONS.md` | Codex向け作業指示                |
| `.env.example`             | 環境変数例                       |
| `DEPLOYMENT.md`            | Vercel・Supabase本番デプロイ手順 |
| `OPERATIONS.md`            | 日常運用・監視・バックアップ     |
| `SECURITY.md`              | セキュリティ境界と公開前監査     |
| `RUNBOOK.md`               | 障害対応・復旧手順               |
| `RELEASE_NOTES.md`         | 初回リリース内容と既知の制約     |

## 3. 想定技術スタック

- Next.js 15+
- React 19+
- TypeScript
- App Router
- Tailwind CSS
- shadcn/ui
- PostgreSQL
- Prisma
- Auth.js
- OpenAI API
- Zod
- Vitest
- Playwright
- Vercel
- Supabase PostgreSQL

## 4. 実装開始方法

### ローカル起動

Node.js 22を使用します。

```bash
npm install
cp .env.example .env
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
npm run dev
```

`.env`へ実値を設定してから実行してください。接続情報やAPIキーはコミットしません。本番手順は`DEPLOYMENT.md`を参照してください。

Codexには最初に以下を指示してください。

```text
このプロジェクト直下のREADME.mdおよび01〜10の設計書、.env.exampleをすべて読んでください。
内容を要約し、矛盾・不足・実装上のリスクを列挙してください。
その後、09_TASKS.mdのPhase 0から順番に実装してください。

各Phaseでは以下を必ず実施してください。
1. 対象タスクを確認する
2. 既存コードを調査する
3. 実装する
4. テストを追加する
5. npm run lint
6. npm run type-check
7. npm run test
8. npm run build
9. 変更ファイル、実装内容、確認方法、残課題を報告する

不明点があっても、設計書の目的と既存仕様から妥当な判断ができる場合は作業を止めずに進めてください。
破壊的変更、課金が発生する操作、秘密情報の入力が必要な操作のみ確認してください。
```

## 5. MVPの完了条件

以下がすべて満たされたとき、MVP完了とします。

- 一般ユーザーがログインできる
- 資格・カテゴリを選択できる
- 問題に回答できる
- 単一選択・複数選択を正しく判定できる
- 正解、不正解、解説を確認できる
- 回答履歴が保存される
- 間違えた問題を復習できる
- お気に入り登録・解除ができる
- ダッシュボードで学習状況を確認できる
- 管理者が問題・選択肢を登録、編集、非公開化できる
- AI追加解説が利用できる
- 一般ユーザーが管理画面へアクセスできない
- lint、型チェック、テスト、buildが成功する
# v1.5.0 Developer資格

Platform Developer IIとJavaScript Developerを追加し、通常演習・復習・60問模試に対応しました。資格ポータルと資格詳細では、5段階難易度、当サービス推奨学習時間、前提資格、公式試験の問題数・制限時間・合格基準、カテゴリ数、Exam Guideの対応Releaseと最終確認日を表示します。推奨学習時間と難易度はSalesforce公式値ではなく、試験範囲、推奨実務経験、Trailhead学習量を基にした学習計画用の目安です。
# Salesforce Learning Platform v1.9.0

Phase39ではSalesforce Architect系4資格を追加しました。API費用上限21 USDを守り、公式Exam Guideのカテゴリ比率、コード検証、独立AIレビューを通過した問題だけを公開しています。

- Platform Data Architect: 80問
- Sharing and Visibility Architect: 80問
- Integration Architect: 80問
- Identity and Access Management Architect: 60問
# Phase45 正式公開準備

問い合わせはDBへ保存し、外部メール送信は未実装です。Stripe Sandboxと`BILLING_ENFORCEMENT_ENABLED=false`を維持しています。正式公開前の本人・専門家対応は`docs/PRODUCTION_LAUNCH_CHECKLIST.md`を参照してください。
# v1.15.0 Analytics・SEO公開基盤

- Cookie同意後、Production正規OriginだけでGA4 / Clarityを読み込む安全なno-op構成
- Metadata API、canonical、sitemap、robots、OGP、manifest、JSON-LD
- FAQ、パンくず、公開資格詳細、Cookieポリシー
- 管理画面で設定有無だけを安全に確認
- DB migrationなし、Stripe Sandboxと`BILLING_ENFORCEMENT_ENABLED=false`を維持

運用手順は[Analytics Guide](docs/ANALYTICS_GUIDE.md)、[SEO Guide](docs/SEO_GUIDE.md)、[Search Console Guide](docs/SEARCH_CONSOLE_GUIDE.md)を参照してください。
