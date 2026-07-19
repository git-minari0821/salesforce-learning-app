# 運用手順

## 日次・週次確認

- Vercelの5xx、Function timeout、DB接続エラーを確認する。
- Supabaseの接続数、容量、バックアップ状態を確認する。
- OpenAI usageと管理画面のトークン集計を確認する。本文はログへ保存しない。
- 公開問題の出典・`verifiedAt`が古いものをレビューする。

## 問題データ運用

- 手入力・AI生成・CSV取込は管理画面でレビューする。
- AI生成は必ずDRAFTで保存し、公式資料確認後にPUBLISHEDへ変更する。
- CSV取込前にプレビューし、重要な一括更新はATOMICモードを使う。
- 問題バックアップは管理画面のCSVエクスポートを利用し、アクセス制限された保管先へ保存する。

## DBバックアップ

- Supabaseの契約プランで利用可能な自動バックアップ/PITRと保持期間を運用開始前に確認する。
- migration前に復旧点または論理バックアップを確認する。
- 復旧後はmigration履歴、User/Question/Answer/AiTutorUsage件数、外部キー、主要導線を確認する。

## seed

seedは資格・カテゴリをupsertするが、`sourceNote=phase-1-seed`の問題を削除して再作成する。再実行で件数は増えない一方、該当問題に回答履歴があると外部キー制約で失敗するため、本番では初回投入時だけ明示実行する。

## Rate Limit

現在のAI Rate Limitはプロセスメモリ内であり、Vercelの複数インスタンス間では共有されない。費用上限はOpenAI側Project Limitsも設定する。共有制限が必須になった時点で`UPSTASH_*`を使用する実装へ切り替える。
