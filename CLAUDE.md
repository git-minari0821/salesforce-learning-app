# CLAUDE.md — トケル（旧 Salesforce Learning Platform）開発引き継ぎ

> このファイルは Claude Code が最初に読む指示書です。旧担当は Codex で、`10_CODEX_INSTRUCTIONS.md` と `CODEX_FIRST_PROMPT.md` が存在します。ルールの正本は本ファイルとし、設計の詳細は既存ドキュメント（01〜12、docs/）を参照してください。判断が割れたら `DECISIONS.md` に記録してから進めること。

## 1. プロジェクト概要

- サービス名: **トケル（旧 Salesforce Learning Platform）**（2026-11-29 決定。同日に一度決めた「CertLab」は撤回）。**表示名は 2026-12-01 にオーナー指示で前倒しして「トケル」へ切り替え済み**
  - ドメインは `tokeru.dev` を予定。**ドメインの取得・接続は後の段階で行う**（それまで URL は https://salesforce-learning-app.vercel.app/ のまま。リポジトリ名・内部識別子も変えない）
  - 公開表示（サイト名・メタデータ・OG画像・法務ページ・LP 文言）は「トケル」でベンダー中立。表示名・説明文の正本は `src/lib/brand.ts`（DECISIONS.md 2026-12-01 参照）
- 内容: IT資格の学習プラットフォーム。オリジナル問題の演習・復習・模試・学習分析を提供する
- 現状（v1.15.0）: Salesforce 21資格 / 2,040問を公開中。本番 https://salesforce-learning-app.vercel.app/
- 方向性: Salesforce 以外のベンダーへ拡張する（§8）。問題はすべてオリジナル作成で、本試験の流出問題・ダンプは絶対に扱わない

## 2. 技術スタック

- Next.js 16 / React 19 / TypeScript（strict）/ Tailwind CSS 4 + shadcn
- Prisma 7.8 + PostgreSQL（Supabase、runtime は Pooler URL、migration は Direct URL）
- Auth.js v5 beta（Google OAuth のみ、Prisma Adapter、DBセッション）
- Stripe（Sandbox のみ稼働。`BILLING_ENFORCEMENT_ENABLED=false` の間は課金制御なし）
- 問題の作り方（2026-11-29 決定）: **セッション完結**。Claude Code セッションで執筆 → 既存の検証コードで形式チェック → 別コンテキスト（別セッション/サブエージェント）の誤り探し専任レビュー → 既存のシード/CSV 経路で下書き投入 → レビュー通過後に公開
- Claude API（Anthropic）のパイプライン（生成・レビュー）は**休眠**。削除せずテストも維持する（DECISIONS.md 参照）
- デプロイ: Vercel。Node 22.x

## 3. 構成の要点

- `src/app/` ルーティング（(auth) / (user) / admin / api）
- 業務ロジックは `src/services/`、DB アクセスは `src/repositories/` と services 経由。UI から Prisma を直接呼ばない
- 入力検証は Zod（`src/schemas/`）、環境変数は `src/lib/env.ts` のスキーマが正本。必須: DATABASE_URL / DIRECT_URL / AUTH_SECRET（32文字以上）
- 認可はサーバー側で必ず再検証する（Middleware だけに依存しない）

## 4. 開発コマンド（Phase 完了時は全て成功させる）

```bash
npm run lint
npm run type-check
npm run test
npm run build
npm run test:e2e   # E2E が使える場合
```

## 5. 実装原則（旧 Codex 指示書から継承）

- Server Component を優先し、クライアントコンポーネントは最小限
- `any` を安易に使わない。エラーを握り潰さない。秘密情報をログに出さない
- 回答前に正解情報をクライアントへ渡さない。正誤判定はサーバー側
- 既存の回答履歴を破壊しない。回答履歴のある問題を安易に物理削除しない
- 画面にはローディング／空／エラー状態を実装する
- 作業は Phase 単位。一度に複数 Phase を混ぜない。完了時は旧指示書 §6 の報告形式で報告する
- 設計と異なる実装が必要なら、先に `DECISIONS.md` へ背景・決定・理由・影響・代替案を記録する

## 6. 禁止事項・承認が必要な操作

禁止:
- 本試験の流出問題の収集・登録
- `.env` のコミット、APIキーのソース直書き
- `npm audit fix --force`（major 更新・ダウングレードの自動適用）
- Prisma の `db push` を本番手順にすること
- Stripe の live キー使用（Sandbox のみ許可）
- テスト・型エラーを無視して完了扱いにすること

オーナー（Minari）の承認が必要:
- 課金が発生する外部サービスの利用・上限変更
- 本番データの削除、認証方式の大幅変更、主要エンティティの削除
- 秘密情報の新規入力・ローテーション

## 7. AIチューター（ユーザー向けAI質問）は削除する【2026-11-29 オーナー決定】

- 決定: ユーザー向けの AI質問機能（ai-tutor）は **機能ごと削除** する。理由は OpenAI API コストのリスク（月次上限が未実装で、料金ページの「Free 月3回／Pro 月50回」という約束と実装が乖離していた）
- 削除範囲:
  - `src/app/api/ai-tutor/`（route とテスト）
  - `src/services/ai-tutor-service.ts` と関連テスト、`src/schemas/ai-tutor.ts`
  - AI質問の UI コンポーネントと導線（演習・回答画面の「AIに質問」系）
  - レート制限の tutor 専用分（`checkTutorRateLimit` 等。使用箇所がなくなれば）
  - 料金ページ・LP・FAQ の「AIへの追加質問」表記（Free 月3回／Pro 月50回）。Pro の価値訴求は「全資格・全問題／正解するまで復習・弱点集中／学習分析」で組み直す
  - AiTutorUsage テーブルは、既存データの扱いを DECISIONS.md に記録したうえで migration で削除する（履歴データを消す変更なので独断で進めない）
- 削除しないもの: **管理側の問題生成 AI**（ai-generation）は別機能。こちらはオーナーが実行を管理するバッチ処理で、実行前に概算コストを提示して承認を得る運用は継続する
- 問題生成の env は 2026-11-29 に `ANTHROPIC_API_KEY` / `ANTHROPIC_MODEL` へ移行した（OPENAI_* は廃止）
- 進捗: Phase B（2026-11-29）で API・サービス・UI・レート制限・料金表記・管理ダッシュボード集計を削除済み。AiTutorUsage テーブルはオーナー承認のうえ削除 migration を追加（本番への `prisma:deploy` はマージ後に実行。DECISIONS.md 参照）

## 8. ベンダー拡張の方針

- 最終像: IT資格を広く網羅する「トケル」。**各ベンダーの現行資格を原則すべて対象**（2026-11-29 決定、対象一覧は docs/CERTIFICATION_MASTER_LIST.md）。ただし 1 資格 = 60〜120 問の品質ゲート（生成→検証→AIレビュー→公開監査）を通すため、需要順に段階追加する
- **第1期（2026-11-30 オーナー決定）: 新規26資格だけを対象にし、それ以外は第2期以降に回す。** 実施順は AWS → Azure → Google Cloud → Salesforce → OutSystems → 国内 → インフラ。対象の一覧と注記は docs/CERTIFICATION_MASTER_LIST.md の「着手順」が正本（DECISIONS.md 参照）
  - AWS: SAA / DVA / SOA / AI Practitioner / SAP / Data Engineer Associate
  - Azure: AZ-104 / AZ-204 / AI-102 / DP-900 / SC-900 / AZ-305
  - Google Cloud: ACE / Professional Cloud Architect / Professional Data Engineer / Professional ML Engineer
  - Salesforce: Agentforce Specialist（公開済みのため改訂扱いを確認）/ Data Cloud Consultant
  - OutSystems: Associate Developer
  - 国内: ITパスポート / 基本情報技術者 / 応用情報技術者（午前のみ）/ 情報セキュリティマネジメント / G検定
  - インフラ: CCNA（v2.0）/ LinuC レベル1
  - IPA の4試験と CCNA は、制度移行の注記を公式で確認してから着手する
- 入門資格の公開済み（第1期の前に完了）: AWS CLF-C02 / Azure AZ-900 / Google Cloud Digital Leader
- 前提作業: Certification にベンダー次元がない（portalCategory は Salesforce 内分類）。Vendor テーブル新設または vendor 列追加＋既存21資格への salesforce 一括付与、ポータルの「ベンダー→資格」2階層化、"Salesforce" 固定文言・SEO の変数化
- 注意: Azure AI-900 は 2026-06-30 終了予定で後継は AI-901。OutSystems の Professional Developer は単独試験ではない

### 課金モデル【2026-11-29 オーナー決定】

- 方式: サブスクリプション（Pro 月額 ¥980 は現行踏襲）
- **無料範囲: ベンダーごとに「最初に取る入門資格」を1つだけ無料**にする。それ以外の資格はすべて Pro 限定
  - Salesforce: Platform Foundations（Associate）
  - AWS: Cloud Practitioner（CLF-C02）
  - Azure: AZ-900
  - Google Cloud: Cloud Digital Leader
  - OutSystems: Associate Developer
  - 国内資格を追加する場合も、入門にあたる1資格を無料枠にする
- 無料枠の資格は演習・復習・模試までフルに使える前提（「入口で体験→次の資格から課金」の導線が狙い）。ゲスト体験とは別物として、ログイン後の無料範囲として設計する
- **現行との差分**: 現在の料金ページは Free = Administrator のみ。このモデルでは Salesforce の無料枠が Foundations に移る。料金ページ・LP の表記と、課金制御（BILLING_ENFORCEMENT_ENABLED を有効化するタイミング）も合わせて切り替える
- 実装メモ: 無料枠は資格側のフラグ（例: Certification.isEntryFree）で管理し、ベンダー追加時はそのベンダーの入門資格にフラグを立てる。認可判定はサーバー側で行う既存原則どおり
- 移行時の注意: 課金制御が無効な現在は全機能が無料で使えている。制御を有効化する際は、既存ユーザーの学習履歴・進捗を壊さず、有料化の告知期間を設けること（DECISIONS.md に記録）

## 9. 既知の問題（優先度順）

1. **Supabase 無料プランの自動 pause（2026-11-29 に実際に発生）**: DB が止まると /certifications が 500、ログインが Auth.js の Server error になる。LP は統計フォールバックで無事に見えるため気づきにくい。対策: 定期アクティビティでの延命、公開時の Pro 化、pause 検知。障害時はまず Supabase の状態を確認（RUNBOOK.md 参照）
   - Phase A（2026-11-29）: `GET /api/health` と Vercel Cron（毎日 06:00 JST）を追加。外部死活監視と Pro 化はオーナー判断で未実施
2. 依存パッケージの脆弱性残存。Phase A（2026-11-29）で Critical 2 / High 21 / Moderate 18 → Critical 0 / High 9 / Moderate 9 に改善（本番ツリーは High 6、いずれも build/CLI 経路）。Prisma は 7.10.1 へ更新済み。vitest は npm 10.9.2 の不具合で更新保留（SECURITY.md 参照）
3. レート制限: Phase A で Upstash 共有ストアを実装し、Vercel Production の build で必須化した（未設定なら build 失敗）。**本番反映の前に、オーナーが Upstash を作成して Vercel に `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` を登録する必要がある**
4. UX（2026-11-29 実地確認）: 料金ページの Free ボタンが白地に白文字でほぼ不可視／ログイン画面の「社内のGoogleアカウントで続行してください」という文言／ゲスト体験なし／料金表示と「課金準備中」説明の併記が分かりにくい
5. ログインが Google のみ。メールリンク認証の追加を検討

## 10. 作業順（当面）

- Phase A: 依存関係の再 audit と安全な更新、レート制限の本番必須化、Supabase pause 対策
- Phase B: UX 修正（Free ボタン、ログイン文言、料金ページの状態説明の一本化）と AIチューター削除（§7）
- Phase C: Vendor 次元追加＋ポータル2階層化（全ベンダー実装を先行。表示名の切り替えは 2026-12-01 に前倒しで実施）
  - 2026-11-29: Vendor テーブル・ポータル2階層化・ブランド名の `src/lib/brand.ts` 集約まで実装（DECISIONS.md 参照）
- Phase D: AWS CLF-C02 の資格登録と問題パイプライン実行
  - 2026-11-29: 完了。ベンダー別プロンプト（`exam-context.ts`）を実装し、CLF-C02 を65問で公開（生成費用 2.30 USD、模試有効）
- Phase E: Azure AZ-900 と共通パイプライン化
  - 2026-11-29: ベンダー資格を設定1件で追加できる共通パイプライン（`certification-pipeline-configs.ts` ＋ `scripts/vendor-cert-*.ts`）に置き換え、AZ-900 の設定と Azure のプロンプト文脈を追加。登録・生成（上限 4.0 USD）・公開はオーナー承認後に実行
- 第1期（2026-11-30〜）: §8 の26資格を、1資格1セッションで順に作成する。レビューは別コンテキストで1資格1回・全問まとめて行い、修正するのは「正解の誤り」「解説の事実誤認」だけ（軽微な指摘は記録して通す）。書き直し分の再確認は次の資格のレビューに同梱する（docs/QUESTION_AUTHORING.md）。公開条件を満たせば**承認なしで公開**し、次の資格へ進む（2026-11-30 オーナー決定。費用が発生する操作は従来どおり承認）
  - 2026-11-30: AWS AI Practitioner（AIF-C01）を66問作成・レビュー合格し、オーナー承認のうえ65問で公開（模試有効）
  - 2026-11-30: AWS Solutions Architect - Associate（SAA-C03）を67問作成・レビュー全問合格し、承認なしの運用で65問を公開（分野別 20/17/15/13、予備2問は下書き）
  - 2026-11-30: AWS Developer - Associate を DVA-C03（2026-12-01 から出題、C02 は同日終了）で68問作成・レビュー全問合格し、65問を公開（分野別 20/17/14/14、予備3問は下書き）
  - 2026-11-30: AWS CloudOps Engineer - Associate（SOA-C03）を69問作成・レビュー全問合格し、65問を公開（分野別 14/14/14/11/12、予備4問は下書き）
  - 2026-11-30: AWS Data Engineer - Associate（DEA-C01、Exam Guide v1.1）を68問作成・レビュー全問合格し、65問を公開（分野別 22/17/14/12、予備3問は下書き）
  - 2026-11-30: AWS Machine Learning Engineer - Associate を MLA-C02（2026-09-29 からベータ出題、C01 英語版は 2026-09-28 終了）で70問作成・レビュー全問合格し、65問を公開（分野別 18/16/16/15、予備5問は下書き）。オーナー指示で AWS の残り資格を第2期から前倒し
  - 2026-11-30: AWS Solutions Architect - Professional を SAP-C03（2026-11-17 から出題、C02 は 2026-11-16 終了）で80問作成・レビュー全問合格し、75問を公開（分野別 19/19/11/11/15、難易度 EASY 8 / MEDIUM 38 / HARD 29、予備5問は下書き）
  - 2026-11-30: AWS Security - Specialty を SCS-C03（2025-12-02 から出題、C02 は 2025-12-01 終了）で70問作成・レビュー全問合格し、65問を公開（分野別 10/9/12/13/12/9、予備5問は下書き）
  - 2026-11-30: AWS DevOps Engineer - Professional（DOP-C02、後継版の告知なし）を81問作成・レビュー全問合格し、75問を公開（分野別 17/13/11/11/10/13、難易度 EASY 8 / MEDIUM 36 / HARD 31、予備6問は下書き）
  - 2026-11-30: AWS Generative AI Developer - Professional（AIP-C01）を79問作成・レビュー全問合格し、75問を公開（分野別 23/20/15/9/8、難易度 EASY 7 / MEDIUM 41 / HARD 27、予備4問は下書き）
  - 2026-12-01: Google Cloud Associate Cloud Engineer（試験ガイドの分野 ~20/~30/~30/~20%）を64問作成・レビュー 62問合格し、60問を公開（分野別 12/18/18/12、難易度 EASY 14 / MEDIUM 32 / HARD 14、予備4問は下書き）
  - 2026-12-01: Google Cloud Professional Data Engineer（試験ガイド v4.2）を63問作成・レビュー全問合格し、60問を公開（分野別 13/15/12/9/11、難易度 EASY 6 / MEDIUM 30 / HARD 24、予備3問は下書き）
  - 2026-12-01: Azure Solutions Architect Expert（AZ-305、Skills measured as of 2026-04-17）を64問作成・レビュー 63問合格し、60問を公開（分野別 16/14/11/19、難易度 EASY 5 / MEDIUM 27 / HARD 28、予備4問は下書き）
  - 2026-12-01: Azure の AZ-204 は 2026-07-31 に廃止のため、後継の AI-200（Azure AI Cloud Developer Associate）を66問作成・レビュー全問合格し、60問を公開（分野別 14/17/14/15、予備6問は下書き）
  - 2026-12-01: Microsoft Security, Compliance, and Identity Fundamentals（SC-900、Skills measured as of 2026-10-21）を69問作成・レビュー全問合格し、60問を公開（分野別 8/16/23/13、予備9問は下書き）
  - 2026-12-01: Microsoft Azure Administrator Associate（AZ-104、Skills measured as of 2026-04-17）を66問作成・レビュー全問合格し、60問を公開（分野別 15/11/15/11/8、難易度 EASY 14 / MEDIUM 33 / HARD 13、予備6問は下書き）
  - 2026-12-01: Azure AI-102 は 2026-06-30 に終了済みのため、後継の AI-103（Azure AI Apps and Agents Developer Associate）で63問作成・レビュー全問合格、60問を公開（分野別 16/20/8/8/8、予備3問は下書き）
  - 2026-12-01: Azure Data Fundamentals（DP-900、Skills measured as of 2026-07-21）を63問作成・レビュー全問合格し、60問を公開（分野別 17/14/11/18、予備3問は下書き）
  - 2026-12-01: Google Cloud Professional Cloud Architect（標準試験、ケーススタディ v6.1）を64問作成・レビュー全問合格し、60問を公開（分野別 15/11/10/9/8/7、難易度 EASY 5 / MEDIUM 27 / HARD 28、予備4問は下書き）
  - 2026-12-01: OutSystems をベンダーに追加し、Associate Developer を ODC 版（O11 版も併存。ODC 版が入口として案内されている）で67問作成・レビュー全問合格、60問を公開（分野別 9/12/9/12/9/9、予備7問は下書き）。問題数・合格点・配点は非公表のため分野はアプリ独自。OutSystems の無料入門資格
  - 2026-12-01: Google Cloud Professional Machine Learning Engineer（Exam guide as of 2026-06-01、Gemini Enterprise Agent Platform 対応版）を63問作成・レビュー全問合格し、60問を公開（分野別 8/9/12/12/11/8、予備3問は下書き）
  - 2026-12-01: IPA をベンダーに追加し、情報セキュリティマネジメント試験（SG、シラバス Ver.4.1）を64問作成・レビュー全問合格、60問を公開（科目Aの重点分野 11/10/10/9・関連分野 8・科目B 事例 12、予備4問は下書き）。Pro 限定
  - 2026-12-01: IPA をベンダーに追加し、ITパスポート試験（シラバス Ver.6.5。CBT・120分・100問、IRT で総合600点かつ各分野300点以上で合格。2027年度春頃に新制度へ移行予定）を104問作成・レビュー全問合格、100問を公開（分野別 ストラテジ35/マネジメント20/テクノロジ45、予備4問は下書き）。国内資格の無料入門資格
  - 2026-12-01: JDLA をベンダーに追加し、G検定（シラバス2024 第1.4版、2026-05-11、G2024#6 から適用）を67問作成・レビュー全問合格、60問を公開（分野別 7/10/11/8/6/5/7/6、予備7問は下書き）。配点は非公表のため分野はアプリ独自。法律問題は AI推進法・AI事業者ガイドライン第1.2版など現行版に基づく
  - 2026-12-01: IPA をベンダーに追加し、基本情報技術者試験（FE、シラバス Ver.9.2・試験要綱 Ver.5.6）を65問作成・レビュー全問合格し、60問を公開（分野別 9/9/15/3/6/9/9、予備5問は下書き）。科目A中心で、科目B は1〜2文で書ける短いトレース・セキュリティ問題のみ（演習画面が改行を保持しないため。DECISIONS.md 参照）。2027年度春頃の新制度でも FE の形式は継続予定
  - 2026-12-01: LPI-Japan をベンダーに追加し、LinuC レベル1 を Version 11.0（2027-01-12 受験開始、10.0 は 2028-01-11 まで）で101・102 を1資格にまとめて66問作成・レビュー全問合格、60問を公開（各試験30問、分野は主題13個で「101: 1.01 …」のように試験番号つき、予備6問は下書き）。無料入門資格
  - 2026-12-01: Databricks をベンダーに追加し、Machine Learning Associate を 2026-12-09 からの新試験（Exam Guide updated 2026-11-10、90分・採点対象45問、合格点は非公表）の出題範囲で67問作成・レビュー 66問合格、60問を公開（分野別 22/12/18/8、予備7問は下書き）。試験は45問だがアプリの公開下限に合わせて60問、模試は45問。Pro 限定
  - 2026-12-01: Databricks Certified Data Analyst Associate（Exam Guide August 2026、2026-10-19 用語更新版。採点対象45問・90分・英語のみ・合格点非公表）を73問作成・レビュー全問合格し、60問を公開（分野別 6/5/3/12/9/10/7/3/5、難易度 EASY 8 / MEDIUM 40 / HARD 12、予備13問は下書き）。公開目標は品質ゲートに合わせ60問、模試は本試験と同じ45問。Pro 限定
  - 2026-12-01: Databricks Certified Generative AI Engineer Associate（試験ガイド Exam Published 2026-03-18、90分・採点対象45問）を70問作成・レビュー全問合格し、60問を公開（分野別 9/8/18/13/5/7、難易度 EASY 10 / MEDIUM 39 / HARD 11、模試45問、予備10問は下書き）。公開ゲート（60問以上）に合わせて公開60問・模試45問とした。Vector Search は「AI Search」、AI Gateway は「Unity Gateway」の現行名で出題。Pro 限定
  - 2026-12-01: Databricks をベンダーに追加し、Databricks Certified Data Engineer Associate（2026-05-04 公開版、試験ガイド 2026-08-06 更新。45問・90分・日本語あり、合格点は非公表）を65問作成・レビュー全問合格し、60問を公開（分野別 3/13/13/10/6/6/9、難易度 EASY 14 / MEDIUM 32 / HARD 14、模試は本試験と同じ45問、予備5問は下書き）。品質ゲートに合わせて公開は60問（DECISIONS.md 参照）。Databricks の無料入門資格
  - 2026-12-01: Cisco をベンダーに追加し、CCNA を v2.0（200-301 CCNA v2.0、2027-02-03 から出題。v1.1 は 2027-02-02 まで）の Exam Topics で68問作成・レビュー全問合格し、60問を公開（分野別 15/15/12/12/6、難易度 EASY 9 / MEDIUM 34 / HARD 17、予備8問は下書き）。v2.0 の一覧にないトピックは扱わない。問題数・合格点は非公表のため模試はアプリ独自。Cisco の無料入門資格
- 2026-12-01: オーナー指示で表示名を「トケル」へ前倒しで切り替え（`src/lib/brand.ts`、ヘッダー・フッター・タイトル・メタデータ・OG・manifest・法務ページ・LP/料金/資格一覧の文言をベンダー中立化）。URL・リポジトリ名・内部識別子は変更なし
- 最終段階: 全ベンダーの資格実装が完了したら、`tokeru.dev` の取得と独自ドメイン設定（canonical・OG の URL 切り替えを含む）
- 並行: 正式公開手続き（法務ページの専門家確認、バーチャルオフィス、税務、Stripe Live、独自ドメイン、バックアップ/PITR 確認、βテスト）— docs/PRODUCTION_LAUNCH_CHECKLIST.md が正本

## 11. 未決定事項

- 「トケル」の商標（J-PlatPat）・`tokeru.dev`・SNS ID の空き確認（未実施。表示名は先行して切り替えたため、ドメイン接続の前に必ず行う）
- ベンダー追加順の最終確定（§8 は推奨）
