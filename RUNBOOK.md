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

## Supabase 自動pause（無料プラン）

2026-11-29 に実際に発生。無料プランは一定期間（目安7日）DBへのアクティビティがないとプロジェクトが pause される。

### 症状

- `/certifications` など DB を読む画面が 500、ログインが Auth.js の「Server error」になる。
- LP は公開統計のフォールバック（21資格 / 2,040問）で正常に見えるため気づきにくい。Vercel ログに `[public-stats] falling back to static stats` が出ていれば DB 停止を疑う。
- `GET /api/health` が 503 で `{"status":"degraded","database":"timeout"|"unavailable"}` を返す。

### 確認と復旧

1. `https://<本番ドメイン>/api/health` を開き、503 か確認する。
2. Supabase Dashboard でプロジェクトの状態が `Paused` か確認する（DB接続情報は画面やチケットに貼らない）。
3. `Restore project` を実行し、完了まで待つ（数分）。
4. `/api/health` が 200 になったら、`/certifications` の表示と Google ログインを確認する。
5. 影響時間を記録する。

### 予防

- Vercel Cron が毎日 06:00 JST（UTC 21:00、Hobby は±1時間の揺れあり）に `/api/health` を呼び、`SELECT 1` で DB アクティビティを発生させる（`vercel.json`）。
- Vercel Dashboard → Project → Cron Jobs で実行履歴と失敗を確認する。
- 外部死活監視（例: UptimeRobot 無料枠）に `/api/health` を登録すると、pause や障害をメールで検知できる（オーナー作業・未実施）。
- 根本対策は Supabase Pro 化（自動pauseなし・PITR利用可。有料のためオーナー承認事項）。正式公開前に判断する。

## APIキー・OAuth Secret・DB password漏洩

1. 対象を直ちに失効/ローテーションする。
2. Vercel環境変数を更新しredeployする。
3. Git履歴、Vercelログ、アクセス履歴を調査する。
4. OpenAI usage、DB監査、OAuth利用履歴を確認する。
5. 影響範囲と再発防止を記録する。古い値はチケットにも残さない。

## rollback

アプリ障害はVercelの直前正常deployへ戻す。DB変更を伴う場合、アプリだけ戻すとschema非互換にならないことを先に確認する。DBは原則前方修正し、復元時はSupabaseバックアップと復旧後チェックリストを使う。
