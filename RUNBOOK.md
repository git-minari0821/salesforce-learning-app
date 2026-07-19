# 障害対応Runbook

## 共通初動

1. 影響開始時刻、URL、status、request IDを記録する。Cookieや本文は記録しない。
2. Vercel/Supabase/OpenAIの状態を確認し、変更直後ならdeployとmigrationを切り分ける。
3. データ破壊を避け、復旧不能な操作前にバックアップを確認する。

## 500 / Prisma Client不整合

- Vercel buildに`prisma generate`の成功ログがあるか確認する。
- `db.<newModel>`がundefinedなら、`npm run prisma:generate`後に全Nodeプロセスを再起動する。
- migration状態は`npx prisma migrate status`で確認する。`db push`で合わせない。

## migration失敗

- 追加migrationを止め、Supabaseと`_prisma_migrations`を確認する。
- 途中まで適用されたSQLを特定し、Prismaの`migrate resolve`は状態を確認した担当者だけが使う。
- 原則は前方修正migration。破壊的rollbackはバックアップ復元または検証済み逆migrationを承認後に行う。
- 復旧後に`prisma migrate status`、テーブル、index、外部キー、主要導線を再確認する。

## Google OAuth失敗

- 本番Origin、`/api/auth/callback/google`、client ID、secret、テスト/公開ステータスを確認する。
- Secretをログや画面へ貼らない。変更後はVercelを再deployする。

## OpenAI API失敗 / Rate Limit

- API key、model、OpenAI status、Project Limits、HTTP statusを確認する。
- 正式解説を表示し続け、AI障害を学習回答障害へ波及させない。
- 429では待機時間を案内する。多重課金防止を無効化しない。

## DB接続失敗

- runtimeがPooler URL、migrationがDirect URLを使っているか確認する。
- Supabase status、接続上限、パスワード変更、SSL要件を確認する。
- 接続文字列をログへ出さず、必要ならSecretを再登録してredeployする。

## APIキー・OAuth Secret・DB password漏洩

1. 対象を直ちに失効/ローテーションする。
2. Vercel環境変数を更新しredeployする。
3. Git履歴、Vercelログ、アクセス履歴を調査する。
4. OpenAI usage、DB監査、OAuth利用履歴を確認する。
5. 影響範囲と再発防止を記録する。古い値はチケットにも残さない。

## rollback

アプリ障害はVercelの直前正常deployへ戻す。DB変更を伴う場合、アプリだけ戻すとschema非互換にならないことを先に確認する。DBは原則前方修正し、復元時はSupabaseバックアップと復旧後チェックリストを使う。
