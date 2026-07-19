# Phase 11 ユーザー・権限管理仕様

## 1. 目的

DBを権限情報の正本として、学習者・編集者・管理者の責務を分離する。管理者はGUIから安全にユーザーのロールと有効状態を変更でき、変更履歴を監査できる。無効化しても学習履歴等は削除しない。

## 2. ロール定義

- `USER`: 通常演習、履歴、復習、お気に入り、回答後のAI補助解説を利用する。
- `EDITOR`: USER権限に加え、資格・カテゴリの閲覧、問題の作成・編集、`DRAFT`と`IN_REVIEW`（画面上のレビュー待ち）の操作を行う。
- `ADMIN`: 全機能を利用し、ユーザー、資格、カテゴリ、問題公開、アーカイブ、AI問題生成、CSV、AI利用量を管理する。

## 3. 権限マトリクス

| 機能 | USER | EDITOR | ADMIN |
|---|---:|---:|---:|
| 学習機能 | 可 | 可 | 可 |
| `/admin` | 不可 | 可 | 可 |
| 資格・カテゴリ閲覧 | 不可 | 可 | 可 |
| 資格・カテゴリCRUD | 不可 | 不可 | 可 |
| 問題作成・編集 | 不可 | 可 | 可 |
| DRAFT・レビュー待ち | 不可 | 可 | 可 |
| 公開・アーカイブ | 不可 | 不可 | 可 |
| AI問題生成・CSV | 不可 | 不可 | 可 |
| AI利用量 | 不可 | 不可 | 可 |
| ユーザー管理 | 不可 | 不可 | 可 |

権限判定は`requireActiveUser`、`requireEditorOrAdmin`、`requireAdmin`および`canEditQuestion`、`canPublishQuestion`、`canManageUsers`へ集約する。画面非表示だけに依存せず、Page、Route Handler、Server Action、Serviceで再認可する。

## 4. 管理画面表示ルール

- USERには管理メニューを表示しない。
- EDITORには問題管理と資格・カテゴリの閲覧導線だけを表示する。
- ADMINにはユーザー管理、AI、CSV、資格・カテゴリCRUD、AI利用量を含む全導線を表示する。
- DB上の最新ロールを使用し、セッションに残った古いロールだけで表示を決めない。

## 5. `/admin/users` 画面

- ADMIN限定。
- 名前、メール、ロール、登録日時、最終ログイン日時、有効状態、versionを表示する。
- 名前・メール検索、ロール、有効状態フィルタを提供する。
- 1ページ50件。フィルタを維持してページ移動する。
- PC・タブレット・モバイルでカード型のレスポンシブ表示を用いる。
- Empty State、Loading、Toast、変更確認ダイアログを共通UI方針に合わせる。
- 対象ユーザーの監査ログを新しい順に最大20件表示する。

## 6. 有効化・無効化

- ADMINだけが変更できる。
- 無効化は`User.isActive=false`とし、Userを物理削除しない。
- 無効化時は対象UserのAuth.js `Session`を削除する。
- 回答、演習セッション、お気に入り、AI利用履歴は保持する。
- 各保護リクエストでDBの`isActive`を再確認し、既存セッション中でも無効ユーザーを拒否する。

## 7. ロール変更と保護

- USER、EDITOR、ADMIN間の変更は確認ダイアログ後に実行する。
- 自分自身のロール変更・無効化は`SELF_CHANGE_FORBIDDEN`で拒否する。
- 有効ADMINが1人のとき、そのADMINの降格・無効化は`LAST_ACTIVE_ADMIN`で拒否する。
- ユーザーの物理削除APIは提供しない。

## 8. 楽観ロック

- `User.version`は1から開始する。
- クライアントは読み取ったversionを更新APIへ送る。
- Serializable transaction内で現在versionを照合し、`updateMany({id, version})`で更新する。
- 成功時にversionを1増やす。競合は`VERSION_CONFLICT`（HTTP 409）とする。

## 9. 監査ログ

`UserRoleChangeLog`へactor、target、変更前後のrole・isActive、actionType、note、requestId、createdAtを保存する。actionTypeは`ROLE_CHANGED`、`USER_DISABLED`、`USER_ENABLED`、`ADMIN_PROMOTED`、`ADMIN_DEMOTED`。監査ログは物理削除しない通常運用とする。

## 10. DBモデル

- `UserRole`: `USER | EDITOR | ADMIN`
- `User`: `isActive`、`lastLoginAt`、`version`、`updatedById`、`updatedAt`
- `UserRoleChangeLog`: 操作者、対象、変更前後、任意note・requestId
- migrationは既存roleや学習データを更新しない非破壊追加とする。

## 11. API・Server Action・Service

- `PUT /api/admin/users`: active ADMINをRouteとServiceで再認可し、Zod検証後に更新する。
- 資格・カテゴリ変更ActionはADMIN限定。
- 問題作成・編集はEDITOR/ADMIN、公開・アーカイブはADMIN限定。
- AI生成、CSV、AI利用量はADMIN限定。
- 不正IDは404、権限不足は403、競合・保護違反は409、入力不正は400とする。

## 12. 認証連携

- 初回Userの既定ロールはUSER。
- Googleログイン成功時、既存有効Userの`lastLoginAt`だけを更新する。
- DBで無効なUserはログインを拒否する。
- 既存Userのrole・isActiveをログインごとに上書きしない。
- Sessionへrole等を載せるが、保護処理はDBの最新値を再取得する。

## 13. `ADMIN_EMAILS`とDBロール

DBの`User.role`と`User.isActive`を常時の正本とする。`ADMIN_EMAILS`はGoogle OAuthで初回Userを作成した時の初期ADMIN付与に限定する。リスト変更で既存ADMINを降格せず、無効Userを再有効化しない。

## 14. セキュリティ・エラー処理

- Middlewareだけに依存しない。
- ZodでuserId、role、isActive、version、noteを検証する。
- メール、User ID、Cookie等を通常ログへ出さない。
- DB例外や内部構造をレスポンスへ含めない。
- 無効化・権限変更では学習データを削除しない。
- ADMIN昇格・降格を含む全変更で確認ダイアログを表示する。

## 15. レスポンシブ・アクセシビリティ

375px、768px、1280pxで横スクロールなし。主要操作は44px以上、長い名前・メールを折り返す。label、focus表示、キーボード操作、`role=dialog`と`aria-modal`を提供し、ロール・状態は色だけでなく文言でも示す。

## 16. テスト項目

- 未認証・USER・EDITORのユーザー管理拒否、ADMIN成功
- ロール別管理メニュー
- EDITORのDRAFT・レビュー待ち成功、公開・アーカイブ拒否
- 自己変更、最後のADMIN、無効User、競合、不正ID
- ロール変更・有効化・無効化と監査ログ
- Googleログイン時のlastLoginAt、DBロール優先
- 学習データ保持
- 375px、768px、1280px、Console Error 0件

## 17. 完了条件

非破壊migration適用、既存ADMIN/USERと学習件数維持、全ロール境界・監査・無効化・レスポンシブE2E成功、format・lint・type-check・unit test・E2E・build・Prisma validate/status成功をもって完了とする。
