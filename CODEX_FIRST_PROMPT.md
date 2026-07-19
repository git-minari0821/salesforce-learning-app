# Codexへ最初に送る指示

このフォルダをプロジェクトルートとして開いてください。

最初に以下のファイルをすべて読んでください。

- README.md
- 01_REQUIREMENTS.md
- 02_BASIC_DESIGN.md
- 03_SCREEN_SPEC.md
- 04_DATABASE_DESIGN.md
- 05_API_SPEC.md
- 06_DETAILED_DESIGN.md
- 07_AI_SPEC.md
- 08_SECURITY_TEST.md
- 09_TASKS.md
- 10_CODEX_INSTRUCTIONS.md
- .env.example

読了後、まだ実装は開始せず、以下を日本語で報告してください。

1. このシステムの目的
2. MVP機能
3. ユーザー種別と権限
4. 主要なデータモデル
5. 問題演習から回答保存までの処理
6. 実装上のリスク
7. 設計書内の矛盾または不足
8. Phase 0の具体的な作業手順

報告後、重大な矛盾がなければ09_TASKS.mdのPhase 0を実装してください。

実装後は必ず以下を実行してください。

- npm run lint
- npm run type-check
- npm run test
- npm run build

エラーがあれば修正し、すべて成功した状態でPhase 0の完了報告をしてください。
