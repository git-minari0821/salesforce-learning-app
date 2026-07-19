# Codex実装タスク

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
