# Phase 12 複数資格・模試モード仕様

## 1. 目的

Salesforce認定Platform App BuilderとPlatform Developer Iを追加し、資格別に問題・カテゴリ・分析・AI生成・CSVを分離する。通常演習を変更せず、サーバー時刻・サーバー採点・所有者検証を備えた本番試験想定の模試を追加する。問題はすべてオリジナルとし、流出問題・試験ダンプ・実問題の再現を禁止する。

## 2. 追加機能

- 新資格2件と資格別カテゴリ
- 資格・カテゴリの試験設定管理
- 問題の模試対象設定
- 模試開始、ランダム出題、回答自動保存、見直し、問題パレット、タイマー、提出、結果、再受験
- 模試と通常演習を分離した履歴保存
- AI生成、CSV、問題管理での新資格利用
- 資格別集計構造の維持

## 3. 公式情報と不確かな値の扱い

2026-07-19時点のSalesforce公式Trailhead資格ページ・Cert Prepを参照する。

- App Builder公式URL: `https://trailhead.salesforce.com/credentials/platformappbuilder`
- Platform Developer学習URL: `https://trailhead.salesforce.com/content/learn/trails/platform-developer-i-certification-study-guide`
- App Builder公式カテゴリ比率: Salesforce Fundamentals 23%、User Interface 17%、Data Modeling and Management 22%、Business Logic and Process Automation 28%、App Deployment 10%
- Platform Developer公式カテゴリ比率: Developer Fundamentals 27%、Process Automation and Logic 28%、User Interface 25%、Testing, Debugging, and Deployment 20%

試験時間、問題数、合格基準は公式ページから確実に取得できない場合は`null`で登録し、`mockExamEnabled=false`とする。資格自体は学習・AI・CSVで選択できるよう公開するが、模試設定は「未設定（DRAFT相当）」としてADMINが入力・有効化するまで開始不可とする。

## 4. DB設計方針

通常演習への回帰リスクを下げるため`PracticeSession`は拡張せず、`MockExamSession`系モデルを新設する。migrationは列・enum・テーブル・index・FKの追加だけとし、既存データを更新・削除しない。

### Certification追加列

- `examDurationMinutes Int?`
- `examQuestionCount Int?`
- `passingScorePercent Int?`
- `officialUrl String?`
- `outlineVerifiedAt DateTime?`
- `mockExamEnabled Boolean @default(false)`

### Category追加列

- `examWeightPercent Int?`
- `outlineVerifiedAt DateTime?`

### Question追加列

- `isMockExamEligible Boolean @default(false)`
- `mockExamWeight Int @default(1)`

対象問題は`PUBLISHED`、`deletedAt=null`、`verifiedAt!=null`、`isMockExamEligible=true`かつ公開中の資格・カテゴリに限定する。

### 模試モデル

- `MockExamSession`: user、certification、状態、サーバー開始・期限・提出時刻、スナップショット化した問題数・合格基準・制限時間、score、正解数、未回答数、所要時間、version
- `MockExamSessionQuestion`: question、固定position、見直しフラグ、回答
- `MockExamAnswer`: 選択保存時刻、採点後のisCorrect（提出前はnull）
- `MockExamAnswerSelectedChoice`: 保存した選択肢集合

状態は`IN_PROGRESS | SUBMITTED | AUTO_SUBMITTED | ABANDONED`。開始APIが即時開始するため`NOT_STARTED`は永続化しない。

## 5. 資格・カテゴリ管理

- ADMINは全試験設定とカテゴリ比率、問題の模試対象・weightを編集できる。
- EDITORは資格・カテゴリを閲覧し、問題の本文・選択肢・レビュー待ちは操作できるが、模試設定・対象設定・公開は変更できない。
- 試験設定は資格マスタへ集中し、コードへ資格別の時間・問題数・合格点を固定しない。
- 同名カテゴリも`@@unique([certificationId, slug])`で資格別レコードとする。

## 6. 初期データ

seedはslugによるupsertで新資格・カテゴリだけを追加し、既存問題を削除・上書き・再作成しない。新資格の問題は自動作成せず、AI（実呼び出しなし）、CSV、手入力からDRAFTで追加できるようにする。

## 7. 模試開始

`POST /api/mock-exams`へ`certificationId`を送る。active USER/EDITOR/ADMINが利用可能。

開始条件:

- 資格が公開中かつ`mockExamEnabled=true`
- 問題数・時間・合格基準が有効範囲で設定済み
- 対象問題が設定問題数以上

問題選定はカテゴリ比率から最大剰余法で目標件数を求め、カテゴリ内で`mockExamWeight`を考慮したランダム順に抽出する。不足カテゴリ分は同資格の未選択対象問題で補完する。重複を禁止し、最終順序をランダム化してDBへ固定する。選択肢順は既存Choice.sortOrderを維持し、回答保存との対応を単純化する。

## 8. 模試進行・タイマー

- `startedAt`と`expiresAt`はサーバーで設定する。
- クライアントには`serverNow`と`expiresAt`を返し、表示差分を補正する。
- 5分前・1分前を文言付きで警告する。
- 各取得・保存・提出時にサーバー時刻を確認する。
- 期限後の取得または保存は同一transactionでAUTO_SUBMITTEDへ確定し、回答変更を拒否する。
- reload・別タブでも`expiresAt`は変えない。

## 9. 出題情報

提出前レスポンスに`isCorrect`、Choice.isCorrect、総合解説、選択肢別解説を含めない。問題文、形式、必要選択数、選択肢ID・本文、保存済み選択、見直し状態、パレット状態だけを返す。

## 10. 回答保存

`PUT /api/mock-exams/{sessionId}/answers`でsessionQuestionId、selectedChoiceIds、isMarked、versionを送る。

- session/user/question/choice所属をDBで再照合
- SINGLEは0または1件、MULTIPLEは0からcorrectChoiceCount件まで
- 未回答は空配列で保存可能
- IN_PROGRESSかつ期限前だけ変更可能
- transaction内でAnswerをupsertし、選択集合を置換
- session versionによる楽観ロック

## 11. 提出・採点

`POST /api/mock-exams/{sessionId}/submit`。未回答数を事前画面で警告するが提出可能。サーバーが全正解集合を取得し、SINGLE/MULTIPLEとも完全一致で採点する。部分点なし。

- `score = floor(correctCount / questionCount * 100)`ではなく、表示・判定の一貫性のため小数第2位に丸めた正答率をscoreとして保存する。
- `score >= passingScorePercent`で合格。
- 未回答は不正解。
- `submittedAt`、elapsedSeconds、集計値を一度だけ保存。
- 期限超過時はAUTO_SUBMITTED。
- 二重提出は409。

## 12. 結果

提出後だけ正解、正式解説、選択肢別解説、ユーザー選択を返す。得点、合否、基準、回答数、未回答数、所要時間、カテゴリ別正答率、回答数5件以上かつ70%未満の苦手カテゴリ最大3件、問題別結果を表示する。誤答問題は既存の「一度でも不正解」復習に混ぜず、模試結果から資格指定の通常復習セッションを作成できる将来拡張点を設ける。Phase12では結果から誤答問題IDを使った再演習導線を提供する。

## 13. API

- `POST /api/mock-exams`: 開始
- `GET /api/mock-exams/{sessionId}`: 進行状態・問題取得
- `PUT /api/mock-exams/{sessionId}/answers`: 回答・見直し保存
- `POST /api/mock-exams/{sessionId}/submit`: 手動提出
- `GET /api/mock-exams/{sessionId}/result`: 結果
- 既存の資格・カテゴリ・問題管理Server Action: 試験設定を追加

全APIで`getActiveActor`とService再認可を行う。模試設定変更はADMINのみ。

## 14. UI

- `/mock-exams`: 資格選択、概要、不足理由、確認ダイアログ
- `/mock-exams/{sessionId}`: sticky timer、問題、選択肢、前後移動、見直し、モバイル開閉パレット、提出ダイアログ
- `/mock-exams/{sessionId}/result`: 集計、カテゴリ別、問題別解説、再受験
- 管理資格画面: 試験時間、問題数、合格基準、公式URL、確認日、利用可否
- 管理カテゴリ画面: 比率、確認日
- 問題編集画面: ADMINだけ模試対象・weight

375px、768px、1280pxで横スクロールなし。主要ボタン44px以上。色と文言・アイコンで状態を区別し、コード部分だけ局所横スクロールを許可する。

## 15. 複数資格分離

すべての問題抽出・カテゴリ検証・模試集計はcertificationIdを条件に含める。AI・CSVの既存Serviceが行うカテゴリ所属検証を維持する。通常演習、履歴、復習、お気に入りはQuestionのcertificationIdを通して分離し、フィルタ未指定時だけ複数資格横断表示を許可する。

## 16. セキュリティ

- 本人のsessionだけ取得・保存・提出可能
- クライアントの得点・正解・時刻を信用しない
- 提出前に正解情報を返さない
- 期限・状態・version・選択肢所属をtransaction内で再確認
- 非公開・未検証・削除済み・対象外問題を出題しない
- 模試設定変更はADMIN限定、USER/EDITORは403
- エラーに正解・内部DB情報を含めない

## 17. エラーコード

- `MOCK_EXAM_DISABLED`
- `MOCK_EXAM_CONFIG_INCOMPLETE`
- `INSUFFICIENT_QUESTIONS`
- `NOT_FOUND`
- `FORBIDDEN`
- `INVALID_CHOICES`
- `VERSION_CONFLICT`
- `EXAM_EXPIRED`
- `ALREADY_SUBMITTED`

## 18. テスト方針

- migration非破壊性、既存Administrator件数・問題所属維持
- seed再実行安全性、新資格・カテゴリ分離
- AI/CSV/管理フィルタの新資格対応（AIはモックのみ）
- 比率抽出、重複なし、問題順保存、問題不足
- 所有者、選択肢所属、回答変更、見直し、version競合
- SINGLE、MULTIPLE完全一致、未回答、二重提出、自動提出、時間延長不可
- 提出前の正解非開示と提出後結果
- ADMIN設定権限、USER/EDITOR拒否
- 375px、768px、1280px、Console Error 0件

## 19. 実装手順

1. Prisma schemaと非破壊migration
2. 資格・カテゴリ・問題管理schema/UI拡張とseed
3. 模試選定・回答・採点Serviceとunit test
4. Route Handler
5. 開始・進行・結果UI
6. E2E用一時データとレスポンシブ・Console確認
7. ドキュメント・品質コマンド

## 20. 完了条件

指定機能・セキュリティ・レスポンシブを満たし、format、lint、type-check、unit test、E2E、build、Prisma validate/status、npm auditが成功すること。接続中DBへのmigrationとVercel実デプロイは明示承認なしに行わない。
