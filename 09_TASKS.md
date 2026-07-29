# Codex実装タスク

## Phase36: Consultant 4資格対応

- [x] Sales Cloud / Service Cloud / Experience Cloud / Field Serviceの公式メタデータ登録
- [x] 公式カテゴリ比率を最大剰余法で120問へ配分
- [x] 資格ごとに生成・コード検証・独立AIレビュー・横断重複検査
- [x] ACCEPTED / ACCEPTED_WITH_NOTESのみ各120問公開
- [x] 問題単位の公開監査ログ保存
- [x] 4資格の60問模試設定と実データ検証
- [x] v1.6.0本番リリース

## 作業ルール

- Phase単位で実装する
- Phase開始前に対象設計書を読む
- 完了後にlint、type-check、test、buildを実行する
- 失敗した場合は原因修正まで行う
- 設計変更が必要な場合は`DECISIONS.md`へ記録する
- APIキー、DBパスワードなどをコミットしない

---

## Phase 0: プロジェクト初期化

- [x] Next.js + TypeScript + App Router作成
- [x] Tailwind CSS
- [x] shadcn/ui
- [x] ESLint
- [x] Prettier
- [x] Vitest
- [x] Playwright
- [x] Prisma
- [x] `.env.example`
- [x] `src/lib/env.ts`で環境変数検証
- [x] 基本ディレクトリ作成
- [x] 共通レイアウト
- [x] エラーページ
- [x] ローディングUI
- [x] `DECISIONS.md`作成

### 完了条件

- 初期画面表示
- lint/type-check/test/build成功

---

## Phase 1: DB・認証

- [x] Prisma schema
- [x] Auth.jsモデル
- [x] 初期マイグレーション
- [x] Seed
- [x] Google OAuthまたはメールログイン
- [x] USER / ADMIN
- [x] `requireUser`
- [x] `requireAdmin`
- [x] `/admin`保護
- [x] ヘッダー、ログアウト

### Seed

- Salesforce 認定アドミニストレーター
- 主要カテゴリ
- サンプル問題10問以上
- 管理者ユーザー指定方法

### 完了条件

- ログイン可能
- 一般ユーザーが`/admin`へアクセス不可
- Seed問題がDBに存在

---

## Phase 2: 資格・カテゴリ・演習設定

- [x] 資格一覧
- [x] 資格詳細
- [x] カテゴリ一覧
- [x] 演習条件フォーム
- [x] セッション作成Service
- [x] 出題対象ALL
- [x] ランダム順
- [x] セッション作成APIまたはAction
- [x] 対象0件エラー

### 完了条件

- 条件指定からセッション作成
- 問題画面へ遷移

---

## Phase 3: 問題回答

- [x] 問題画面
- [x] 単一選択
- [x] 複数選択
- [x] 選択数制御
- [x] 回答送信
- [x] サーバー正誤判定
- [x] 回答履歴保存
- [x] 解説表示
- [x] 選択肢別解説
- [x] 次の問題
- [x] 最終問題で完了
- [x] 結果画面
- [x] 二重回答防止
- [x] 所有者チェック

### 完了条件

- 10問演習を完了できる
- 正誤判定が正しい
- 正解情報が回答前に漏れない

---

## Phase 4: ダッシュボード・履歴

- [x] 総回答数
- [x] 正解数
- [x] 正答率
- [x] 直近7日
- [x] 学習日数
- [x] 連続学習日数
- [x] カテゴリ別正答率
- [x] 苦手カテゴリ
- [x] 学習履歴一覧
- [x] ページネーション
- [x] フィルタ

---

## Phase 5: 復習・お気に入り

- [x] お気に入り登録
- [x] お気に入り解除
- [x] お気に入り一覧
- [x] 間違えた問題一覧
- [x] UNANSWERED対象
- [x] INCORRECT対象
- [x] FAVORITE対象
- [x] 復習セッション作成

---

## Phase 6: 管理画面

- [x] 管理ダッシュボード
- [x] 資格CRUD
- [x] カテゴリCRUD
- [x] 問題一覧
- [x] 問題新規登録
- [x] 問題編集
- [x] 下書き
- [x] レビュー待ち
- [x] 公開
- [x] アーカイブ
- [x] 楽観ロック
- [x] 公開条件検証
- [x] タグ

---

## Phase 7: 品質向上

- [x] ローディングUI・Skeleton
- [x] Empty State
- [x] Error UI・Error Boundary
- [x] 403・404・500ページ
- [x] Toast・成功／失敗メッセージ
- [x] 二重送信防止・送信中表示
- [x] 確認ダイアログ統一
- [x] フォーム離脱警告・保存ショートカット
- [x] レスポンシブ確認
- [x] セキュリティ・クエリ最終確認

---

## Phase 7.5: 管理者向けAI問題案生成

- [x] 生成条件・追加指示フォーム
- [x] OpenAI構造化JSON出力
- [x] 問題単位のZod・業務バリデーション
- [x] プレビュー・編集・採用／除外
- [x] 正常行の一括DRAFT保存
- [x] AI生成メタデータ保存
- [x] ADMIN権限・レート制限・タイムアウト
- [x] レスポンシブ・セキュリティ確認

---

## Phase 8: CSV・AI生成コスト最適化

- [x] UTF-8 BOM CSVテンプレート
- [x] CSVプレビュー・行別バリデーション
- [x] 正常行のみ登録・全件ロールバック
- [x] フィルタ・選択問題エクスポート
- [x] CSV数式インジェクション対策
- [x] CSV生成メタデータ・権限制御
- [x] AI共通プロンプト・Schema最適化
- [x] 複数問の一括API生成
- [x] usage・1問あたりトークン取得
- [x] 設定単価による任意コスト表示
- [x] AI品質・DRAFT固定・レート制限維持

---

## Phase 9: 受験者向けAI追加解説

- [x] 回答後のAI質問導線・1000文字入力
- [x] Responses APIストリーミング表示
- [x] 安全なMarkdown表示・raw HTML無効化
- [x] 本人の回答・問題ID再照合
- [x] 正式解説を信頼源とするプロンプト
- [x] 10分10回レート制限・二重送信防止
- [x] usageの秘密情報なしDB記録・管理者集計表示
- [x] エラー時の正式解説フォールバック
- [x] レスポンシブ・セキュリティ・品質確認

---

## Phase 10: 品質・リリース

- [x] 単体・統合・主要導線E2E
- [x] アクセシビリティ・375/768/1280px確認
- [x] 認証認可・秘密情報・入出力セキュリティ監査
- [x] npm auditと残存リスク整理
- [x] 本番環境変数一覧・`.env.example`
- [x] Node 22・Prisma generate・Node RuntimeのVercel対応
- [x] migration status・deploy/復旧手順
- [x] 運用・バックアップ・障害Runbook
- [x] README・Security・Release Notes更新
- [ ] Vercel実デプロイ（担当者承認後）
- [ ] Supabase本番migration適用（担当者承認後）
- [ ] Google OAuth本番URI変更（担当者承認後）

---

## Phase 11: ユーザー・権限管理

- [x] USER / EDITOR / ADMIN の3ロールと共通権限判定
- [x] `/admin/users` の検索・フィルタ・50件ページネーション
- [x] ロール変更・無効化・再有効化と確認ダイアログ
- [x] 自己変更・最後の有効ADMIN・楽観ロック保護
- [x] 権限変更監査ログと対象ユーザー別直近20件表示
- [x] 無効ユーザーのログイン・既存セッション拒否
- [x] EDITORの問題作成・編集・レビュー待ち操作
- [x] EDITORの公開・アーカイブ・AI・CSV・ユーザー管理拒否
- [x] ADMIN_EMAILSを初回管理者付与に限定
- [x] 375 / 768 / 1280px対応UI
- [x] Prisma schema・非破壊migration・Client生成・validate
- [x] 単体テスト（権限、自己変更、最後のADMIN、競合、監査、セッション失効）
- [x] 接続中DBへのmigration適用・既存件数とロール維持確認
- [x] Phase 11実ブラウザE2E・Console Error 0件

---

## Phase 12: 複数資格・模試モード

- [x] Phase 11実装内容の事後設計書を作成
- [x] Phase 12設計書を作成し、既存設計との矛盾をレビュー
- [x] Platform App Builder / Platform Developer Iの資格・カテゴリ定義を追加
- [x] 資格・カテゴリの試験設定を管理画面から編集可能にする
- [x] 独立した模試セッション・問題順・途中回答・見直しフラグを設計・実装
- [x] サーバー時刻タイマー・自動提出・二重提出防止・サーバー採点
- [x] 模試開始・受験・結果・復習導線のモバイル優先UI
- [x] AI生成・CSV・問題管理で複数資格の所属検証を維持
- [x] 非破壊migration作成・Prisma Client生成
- [x] 接続中DBへの非破壊migration適用
- [x] 新資格・カテゴリseed実行（既存データ不変）
- [x] 実DB E2E・レスポンシブ・Console確認
- [x] format / lint / type-check / test / test:e2e / build / validate / status / audit

---

## Phase 20: Administrator問題拡充（第1段階）

- [x] 100問の公式カテゴリ・難易度計画
- [x] バッチ、API usage、品質結果、leaseの非破壊schema/migration
- [x] 生成とAIレビューの分離
- [x] コード検証・重複類似検出・DRAFT固定
- [x] 最大24 API calls・2ドル予算の前後検査
- [x] 中断・再開・完了単位の二重実行防止
- [x] 不合格分の補充単位作成
- [x] ADMIN専用進捗・品質確認画面
- [x] migration適用と不足3カテゴリ追加
- [x] Administrator第1段階実API生成（97件採用、24回上限で安全停止）
- [x] 生成後の品質・件数・usage検証

---

## Phase 21: 既存機能の品質改善

- [x] Administrator模試設定（60問・105分・65%・有効）の非破壊migration
- [x] 管理画面のAdministrator専用模試設定UI
- [x] 演習の20・30・50問指定を正確に扱う選択処理
- [x] 公開問題不足時に部分セッションを作らず不足件数を表示
- [x] AI生成プロンプトの選択肢品質条件を強化
- [x] コード・AIレビューで選択肢重複、意味重複、長さ偏りを検査
- [x] 単体テストとPlaywright E2Eを追加
- [ ] 接続中DBへのPhase21 migration適用
- [ ] Administrator模試対象の公開・検証済み問題を60件以上準備
- [ ] 実データで60問模試の開始確認

---

## Phase 22: Administrator問題レビュー・公開・模試有効化

- [x] 問題別の採用・要修正・保留・除外レビューUI
- [x] 選択肢、正解、総合・選択肢別解説、品質情報の一覧表示
- [x] 明示ID・資格・AIレビュー・手動採用・versionの公開前再検証
- [x] 確認画面を経由する限定IDトランザクション公開
- [x] 問題レビュー・公開監査ログの非破壊migration
- [x] ADMIN再認証をServer Action・API・Serviceで実施
- [x] 60問候補のカテゴリ・難易度配分を作成
- [ ] Phase22 migration適用
- [ ] 60候補の手動採用判定をDBへ保存
- [ ] 承認後に限定60 IDだけを公開・検証済み・模試対象化
- [ ] 実データ60問模試E2Eとテストセッション削除

---

## Phase 22.5: Administrator latest-exam final quality assurance

- [x] 2026 current Administrator exam blueprint and official sources reviewed
- [x] All 97 Phase20 questions partitioned into explicit review outcomes
- [x] 60-question publication allowlist reselected after current-spec checks
- [x] Category distribution aligned to the current 8-section blueprint
- [x] Uncertain, ambiguous, retired, and unsupported behavior excluded from publication
- [x] Classification overlap/count regression test added
- [x] Apply Phase22 non-destructive migration after approval
- [x] Persist 60 accepted / 6 needs revision / 27 hold / 4 excluded decisions
- [x] Publish only the approved 60 explicit IDs after approval
- [x] Verify audit logs and the real-data 60-question mock exam

---

## Phase 23: Three-certification question expansion

- [x] Define July 2026 official-outline category targets for all 3 certifications
- [x] Generalize resumable generation and separate AI review across certifications
- [x] Preserve DRAFT-only storage and prevent direct publication
- [x] Add semantic duplicate, choice quality, current-GA, and category review gates
- [x] Add App Builder / Platform Developer I mock-exam settings migration
- [x] Add ADMIN-only Phase23 progress view
- [x] Apply the non-destructive Phase23 migration
- [x] Generate 50 Administrator, 120 App Builder, and 120 Developer I candidates
- [ ] Complete final administrator review and stop before publication
# Phase24: Phase23公開前品質保証・依存関係監査

- [x] npm audit 10件の直接/間接依存、Runtime到達可能性、修正版を調査
- [x] Phase23候補290問のDRAFT・未検証・未レビュー・模試対象外を再集計
- [x] 資格別、最大30問単位の管理者レビュー画面
- [x] ACCEPTED / NEEDS_REVISION / ON_HOLD / EXCLUDED判定保存
- [x] コードによる本文・選択肢・正解・解説・旧機能・類似問題検査
- [x] 公開処理を行わないプレビューモード
- [ ] 公式資料による問題単位の人手レビュー（公開前に必須）
- [ ] 依存関係patch/minor更新（個別承認・回帰試験後）
# Phase25: Phase23候補の最終自動品質審査

- [x] 290問を資格別・最大10問単位で独立AIレビュー
- [x] 12観点のStructured OutputsとZod再検証
- [x] ACCEPTED_WITH_NOTESを含む5段階判定
- [x] コード検証・意味的重複検査による強制降格
- [x] 50回・3ドルの全資格共通上限とAPI前後usage記録
- [x] DBへ中断・再開可能なバッチ、問題別結果、呼び出し履歴を保存
- [x] 40問の決定的無作為サンプルを独立監査
- [x] サンプル監査の重大懸念対象だけを公開候補から降格
- [x] Phase23管理画面に最終判定、理由、サンプル監査結果を表示
- [ ] 公開候補のPUBLISHED化（別Phase・明示承認後）
- [ ] 120問へ不足する資格の補充または修正
# Phase26: 3資格の不足分補充

- [x] Phase25公開候補と既存公開問題から不足34問を資格別に計画
- [x] 公式カテゴリ比率・20/60/20難易度比率の不足を優先配分
- [x] 生成計画を34問に固定し、生成・一次AIレビューを実行
- [x] Phase25と同じ独立最終AIレビューとコード検証を実行
- [x] 50回・2ドル上限、usage、途中再開状態をDBへ記録
- [x] DRAFT、未検証、未レビュー、模試対象外を維持
- [ ] Administrator不足2問
- [ ] Platform App Builder不足6問
- [x] Platform Developer Iは公開候補120問
# Phase26.5: 3資格120問への最終補充

- [x] Administrator最大4問、App Builder最大8問の二段階補充
- [x] 現在の公開候補と公式比率差からカテゴリ・難易度を配分
- [x] 必要数到達後の追加生成停止
- [x] 生成時AIレビューとPhase25相当の独立最終レビュー
- [x] 20回・1ドル上限、usage、中断再開状態を保存
- [x] Administrator公開後予定120問
- [x] Platform App Builder公開後予定120問
- [x] Platform Developer I公開後予定120問を維持
- [x] 全新規問題でDRAFT・未検証・未レビュー・模試対象外を維持
## Phase27: 依存更新・3資格公開・本番反映

- [x] Next.js / Auth.js / fast-uriの非majorセキュリティ更新
- [x] Prisma 7.9.0の回帰リスク確認と7.8.0へのグループ単位ロールバック
- [x] 最終レビュー合格済み290問を資格単位トランザクションで公開
- [x] 問題単位の公開監査ログ
- [x] 3資格の60問模試を実データで検証
- [ ] GitHub main / Vercel Production反映と本番スモークテスト
## Phase28: Salesforce資格ポータル

- [x] 資格カテゴリ・日本語名を資格マスタへ追加
- [x] 予定資格をComing Soonとして登録
- [x] 資格一覧・模試一覧の共通カードUI
- [x] 資格検索・カテゴリフィルター
- [x] 1列 / 2列 / 4列レスポンシブ
- [x] 本番migration・GitHub・Vercel反映

## Phase29: 学習体験・UI/UX・運用性

- [x] 資格ポータルの更新メタデータ・公式導線・統一カード
- [x] サーバー側ルールによる資格別学習推薦
- [x] 純粋関数による学習準備度（0〜100・信頼度・注意書き）
- [x] 5種類の模試モードと固定問題順
- [x] 模試履歴・直近5回比較
- [x] 回答後の問題フィードバックと管理者ステータス監査
- [x] アクティブナビ・44px操作領域・レスポンシブ改善
- [x] v1.0ドキュメント・本番リリース

## Phase30: 反復学習・弱点可視化・継続支援

- [x] 正解するまで復習・不正解のみ次周回へ引継ぎ
- [x] 周回単位の問題固定・中断再開・所有者検証
- [x] 問題定着状態の純粋関数と通常演習・模試統合
- [x] カテゴリ別正答率・定着・回答数ヒートマップ
- [x] 12週間学習カレンダーと連続・最長連続学習日数
- [x] 今日の学習と日次目標設定
- [x] 復習セッション履歴・再開導線
- [x] v1.1.1本番リリース

## Phase31: 毎日開きたくなる学習UX

- [x] 資格切替式カテゴリヒートマップ
- [x] 期間切替・日別詳細付き学習カレンダー
- [x] 今日の目標カード再構成
- [x] 資格別試験Readyスコア
- [x] 資格カードの学習モード直接導線
- [x] v1.2.0本番リリース

## Phase32: ダッシュボードUIブラッシュアップ

- [x] 今日の学習カード再設計
- [x] 円形試験Readyスコア
- [x] 次に学習すべきカテゴリを1件表示
- [x] 資格切替式カテゴリ表と状態Badge
- [x] Contribution形式カレンダーと日別詳細
- [x] 苦手TOP 3・最近の学習履歴
- [x] 資格カードの5導線レスポンシブ改善
- [x] v1.3.0本番リリース

## Phase33: 学習カレンダーUX改善

- [x] 曜日・日付・週開始日表示
- [x] 今日の強調と簡易統計
- [x] 5段階の回答数凡例
- [x] Hover・Focus・Tap詳細
- [x] 学習なしTooltip・模試アイコン
- [x] レスポンシブ・アクセシビリティ確認
- [x] v1.3.1本番リリース
# Phase34（完了）

- [x] Practice／復習／模試の選択肢順をセッション単位でランダム化・永続化
- [x] 既存セッションの後方互換フォールバック
- [x] Salesforce Certified Platform Foundations の公式設定・カテゴリ登録
- [x] Foundations 120問の独立レビュー合格・公開・模試対象化
- [x] Salesforce Certified Platform Administrator II の公式設定・カテゴリ登録
- [x] Administrator II 120問の生成・独立レビュー・公開
- [x] Foundations / Administrator IIの模試有効化
- [x] Phase34全体の本番リリース
# Phase35 — Developer資格2件・資格情報カード強化

- [x] 公式Exam Guide確認と資格メタデータ設計
- [x] Platform Developer II / JavaScript Developerマスタ・カテゴリ追加
- [x] 各120問生成・独立AIレビュー・重複検査
- [x] 各120問公開・模試対象化
- [x] 全品質確認・v1.5.0本番反映
# Phase37: 現行資格ラインナップ整理と段階追加

- [x] 現行資格・廃止資格・複合認定・非選択式評価の公式確認
- [x] 資格ライフサイクルと利用者向け表示制御の非破壊migration
- [x] Agentforce Specialistの公式カテゴリ・試験設定登録
- [x] Agentforce Specialist 120問の生成・コード検証・独立AIレビュー・公開
- [x] Agentforce Specialist 60問模試の有効化
- [x] API usage・中断再開・公開監査ログの保存
- [ ] Platform Data Architect（API残高20%維持のため未生成）
- [ ] 残り8資格（Phase37ロードマップ順、未生成）
# Phase38: 商用化UIモック

- [x] 公開ランディングページ
- [x] Free / Pro料金ページ・比較・FAQ
- [x] Stripe未接続の決済モック
- [x] アカウント・契約情報・AI利用枠モック
- [x] Pro限定表示プレビュー（アクセス制限なし）
- [x] 利用規約・プライバシー・特商法・問い合わせドラフト
- [x] 共通フッター・公開/ログイン後ナビゲーション
- [x] 課金feature flag無効の確認
- [ ] Stripe Checkout / Webhook / Customer Portal
- [ ] 正式課金とFree / Proアクセス制御
# Phase38.1: LP・ヘッダー導線改善（完了）

- [x] サービス名を全画面で `/` へのリンクに変更
- [x] LP専用マーケティングヘッダーを追加
- [x] LPの主要CTAを認証状態で切り替え
- [x] 学習用ナビゲーションと権限境界を維持
- [x] レスポンシブ・アクセシビリティ・回帰テスト
# Phase39: Architect資格4件（完了）

- [x] Salesforce公式Exam Guideの確認と資格・カテゴリ設定
- [x] API費用21 USD上限と20 USD時点の自動再計算
- [x] 生成・コード検証・独立AIレビュー・重複検査
- [x] Platform Data / Sharing and Visibility / Integration Architect 各80問公開
- [x] Identity and Access Management Architect 60問公開（費用上限による安全縮小）
- [x] 公式カテゴリ比率、模試設定、監査ログ
- [x] v1.9.0本番リリース
# Phase40: 資格ポータル改善・Marketing資格

- [x] 資格カードの高さ・情報領域・公式リンク・進捗配置を統一
- [x] 学習導線を「演習・復習・不正解・模試」の4操作へ整理
- [x] 未ログイン閲覧と安全なログイン後callback導線
- [x] Marketing Cloud Engagement Administrator 60問公開・模試対応
- [x] Marketing Cloud Engagement Specialist 60問公開・模試対応
- [x] Marketing Cloud Engagement Developer 60問公開・模試対応
- [x] 公式試験比率、独立AIレビュー、固定ID公開、監査ログ
- [x] API費用上限10.50 USD・160回以内
- [x] v1.10.0本番リリース
# Phase41: Data / Designer 資格

- [x] Salesforce公式Exam Guide・Trailheadによる現行資格情報確認
- [x] CRM Analytics and Einstein Discovery Consultant 60問公開・模試対応
- [x] Platform Strategy Designer 60問公開・模試対応
- [x] コード検証・独立AIレビュー・重複検査・固定ID公開
- [x] API費用6.20 USD・100回上限内で完了

# Phase41.1: 公開統計・資格カード整合

- [x] 公開資格数・公開問題数・模試対応資格数をDBから動的集計
- [x] `CURRENT` / `AVAILABLE` の既存公開状態を互換的に集計
- [x] 30分キャッシュと安全なフォールバック
- [x] LP・料金ページの固定値を廃止
- [x] 資格カードの主要セクション位置とCTAを自然高のまま整列
- [x] 375px / 768px / 1280pxのレスポンシブ回帰テスト

# Phase42: Stripeサンドボックス月額課金基盤

- [x] Stripe SDK・安全な遅延初期化・test key検証
- [x] BillingCustomer / BillingSubscription / StripeWebhookEvent
- [x] Checkout・二重契約防止・Price整合検証
- [x] Webhook署名検証・冪等イベント記録・契約同期
- [x] Customer Portal
- [x] pricing / account / admin/subscriptions
- [x] `BILLING_ENFORCEMENT_ENABLED=false`を維持
- [x] 本人によるStripe秘密環境変数設定
- [x] Stripe Dashboard Customer Portal・Webhook登録
- [ ] テストカード決済とWebhook実イベント確認
- [x] commit・Production反映・v1.12.0 Release
# Phase46・47 Analytics / SEO公開基盤（v1.15.0）

- [x] Cookie同意・再設定
- [x] GA4 / Clarity Productionゲート
- [x] 匿名イベント基盤
- [x] Metadata / canonical / noindex
- [x] sitemap / robots
- [x] OGP / favicon / manifest
- [x] JSON-LD / FAQ / パンくず
- [x] 管理設定状況
- [x] Privacy / Cookie / 運用ドキュメント
- [x] Unit / E2E / Build / Lighthouse確認
