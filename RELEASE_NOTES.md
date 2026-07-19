# Release Notes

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
