# 詳細設計書

## 1. サービス構成

### AuthService

- `requireUser()`
- `requireAdmin()`
- `assertResourceOwner(resourceUserId)`

### QuestionService

- `getPublishedQuestion(questionId)`
- `createQuestion(input, actorId)`
- `updateQuestion(questionId, input, actorId)`
- `archiveQuestion(questionId, actorId)`
- `validateQuestionConsistency(input)`

### PracticeService

- `createSession(userId, input)`
- `getSessionQuestion(userId, sessionId, position)`
- `submitAnswer(userId, sessionId, input)`
- `completeSessionIfNeeded(sessionId)`
- `getSessionResult(userId, sessionId)`

### StatisticsService

- `getDashboardStats(userId)`
- `getCategoryStats(userId, certificationId?)`
- `getWeakCategories(userId)`

### FavoriteService

- `addFavorite(userId, questionId)`
- `removeFavorite(userId, questionId)`
- `listFavorites(userId)`

### AIExplanationService

- `buildContext(question, answer)`
- `streamExplanation(input)`
- `sanitizeUserMessage(message)`

## 2. 演習セッション作成処理

### 入力

- userId
- certificationId
- categoryIds
- target
- order
- count

### 処理手順

1. ユーザー存在確認
2. 資格が公開中か確認
3. categoryIdsが資格に所属するか確認
4. 対象問題を検索
5. target条件を適用
6. orderがRANDOMならシャッフル
7. count件へ制限
8. 0件なら`NO_QUESTIONS_AVAILABLE`
9. Transaction開始
10. PracticeSession作成
11. PracticeSessionCategory作成
12. PracticeSessionQuestionをposition付きで一括作成
13. Transaction終了
14. sessionId返却

### ランダム抽出

MVPではDBから候補IDを取得し、アプリケーション側でFisher-Yates shuffleを使用する。問題数が数万件を超えた場合はDB最適化を検討する。

## 3. 回答送信処理

### Transaction内処理

1. セッション取得
2. userId所有者確認
3. IN_PROGRESS確認
4. PracticeSessionQuestion取得
5. 回答済み確認
6. 問題・選択肢取得
7. selectedChoiceIdsの重複除去
8. 選択肢が問題に所属することを確認
9. 選択数を確認
10. 正解集合と比較
11. Answer作成
12. AnswerSelectedChoice一括作成
13. 現在位置更新
14. 最終問題ならCOMPLETED、completedAt更新
15. 回答結果返却

### 集合比較

```ts
function isExactMatch(selectedIds: string[], correctIds: string[]): boolean {
  if (selectedIds.length !== correctIds.length) return false;
  const selected = new Set(selectedIds);
  return correctIds.every((id) => selected.has(id));
}
```

## 4. 出題対象条件

### ALL

公開中、未削除、対象資格・カテゴリ。

### UNANSWERED

対象ユーザーのAnswerが一件もない問題。

### INCORRECT

以下の2モードを将来選択可能にする。

MVP:

- 一度でも不正解になった問題

将来:

- 最新回答が不正解の問題

### FAVORITE

FavoriteQuestionに存在する問題。

## 5. 連続学習日数

ユーザーのタイムゾーンをAsia/Tokyoとして日付へ変換する。

1. 回答日を重複排除
2. 今日に回答があれば今日から遡る
3. 今日に回答がなく昨日にあれば昨日から遡る
4. 連続しなくなった時点で終了

## 6. 管理画面問題保存

### 新規登録

1. Zod検証
2. 業務整合性検証
3. カテゴリと資格の一致確認
4. 公開条件確認
5. Transaction
6. Question作成
7. Choice作成
8. Tag upsert
9. QuestionTag作成
10. 完了

### 更新

- versionによる楽観ロック
- 更新成功時versionを+1
- 選択肢はMVPでは全件置換
- 回答履歴はChoice IDを参照するため、既に回答がある選択肢の物理削除は避ける
- 推奨実装はChoiceにも`deletedAt`を持たせるか、問題更新時に新version問題を作ること
- MVPでは公開済み問題に回答履歴がある場合、問題本文・正解変更時にQuestionを複製して新versionとして公開する方式を推奨する

## 7. 問題バージョニング

安全性を優先し、以下のルールとする。

- 下書き中: 同一レコード更新可
- 公開済み・回答履歴なし: 同一レコード更新可
- 公開済み・回答履歴あり:
  - 文言のみ軽微修正は同一レコード更新可
  - 正解、選択肢、問題形式変更は新Questionを作成
  - 旧QuestionをARCHIVED
  - sourceNoteに旧IDを記録、または`previousVersionId`追加を検討

## 8. CSV形式

UTF-8 BOM付き推奨。

必須列:

```text
certification_slug
category_slug
question_text
question_type
correct_choice_count
difficulty
explanation
status
choice_1_text
choice_1_correct
choice_1_explanation
choice_2_text
choice_2_correct
choice_2_explanation
```

任意列:

```text
source_url
source_note
verified_at
tags
choice_3_text ... choice_8_explanation
```

tagsはパイプ区切り。

```text
権限|プロファイル|セキュリティ
```

## 9. エラーハンドリング

### ユーザー向け

- 技術詳細を表示しない
- 操作を継続できる文言にする
- 再試行導線を提供する

### ログ

記録項目:

- requestId
- userId
- route
- action
- errorCode
- stack
- timestamp

記録禁止:

- パスワード
- セッションCookie
- APIキー
- AIへ送信した全文
