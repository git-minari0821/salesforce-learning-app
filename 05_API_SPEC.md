# API仕様書

## 1. 共通仕様

- Content-Type: `application/json`
- 認証: Auth.js Session
- 日時: ISO 8601 UTC
- ID: cuid文字列
- バリデーション: Zod
- エラー形式:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "入力内容を確認してください。",
    "details": {
      "field": ["エラーメッセージ"]
    }
  }
}
```

## 2. エラーコード

| HTTP | code             | 用途           |
| ---: | ---------------- | -------------- |
|  400 | BAD_REQUEST      | 不正な要求     |
|  401 | UNAUTHORIZED     | 未認証         |
|  403 | FORBIDDEN        | 権限なし       |
|  404 | NOT_FOUND        | 対象なし       |
|  409 | CONFLICT         | 重複・状態競合 |
|  422 | VALIDATION_ERROR | 入力検証       |
|  429 | RATE_LIMITED     | 回数制限       |
|  500 | INTERNAL_ERROR   | サーバーエラー |

## A-001 演習セッション作成

- Method: `POST`
- Path: `/api/practice/sessions`
- 権限: USER / ADMIN

### Request

```json
{
  "certificationId": "cert_xxx",
  "categoryIds": ["cat_xxx"],
  "target": "ALL",
  "order": "RANDOM",
  "count": 10
}
```

### Validation

- count: 1〜100
- categoryIdsは指定資格に所属
- 公開問題のみ
- 対象問題0件なら422

### Response 201

```json
{
  "sessionId": "session_xxx",
  "questionCount": 10,
  "firstQuestionUrl": "/practice/session/session_xxx"
}
```

## A-002 セッション問題取得

- Method: `GET`
- Path: `/api/practice/sessions/{sessionId}/questions/{position}`
- 権限: 所有者

### Response 200 回答前

```json
{
  "session": {
    "id": "session_xxx",
    "position": 1,
    "total": 10
  },
  "question": {
    "id": "question_xxx",
    "categoryName": "セキュリティとアクセス",
    "questionText": "問題文",
    "questionType": "MULTIPLE",
    "correctChoiceCount": 2,
    "difficulty": "MEDIUM",
    "isFavorite": false,
    "choices": [
      {
        "id": "choice_a",
        "text": "選択肢A",
        "sortOrder": 1
      }
    ]
  },
  "answer": null
}
```

回答前レスポンスに`isCorrect`や正解フラグを含めない。

## A-003 回答送信

- Method: `POST`
- Path: `/api/practice/sessions/{sessionId}/answers`
- 権限: 所有者
- レート制限: 60回/分/ユーザー

### Request

```json
{
  "practiceSessionQuestionId": "psq_xxx",
  "selectedChoiceIds": ["choice_a", "choice_c"],
  "responseTimeMs": 42000
}
```

### 判定

選択集合と正解集合の完全一致。

### Response 201

```json
{
  "answerId": "answer_xxx",
  "isCorrect": true,
  "correctChoiceIds": ["choice_a", "choice_c"],
  "selectedChoiceIds": ["choice_a", "choice_c"],
  "explanation": "総合解説",
  "choices": [
    {
      "id": "choice_a",
      "isCorrect": true,
      "explanation": "選択肢解説"
    }
  ],
  "isLastQuestion": false,
  "nextPosition": 2
}
```

### Conflict

同一PracticeSessionQuestionへ回答済みの場合409。既存回答を返してもよいが、二重登録しない。

## A-004 お気に入り登録

- Method: `PUT`
- Path: `/api/questions/{questionId}/favorite`

### Response 200

```json
{
  "isFavorite": true
}
```

## A-005 お気に入り解除

- Method: `DELETE`
- Path: `/api/questions/{questionId}/favorite`

### Response 200

```json
{
  "isFavorite": false
}
```

## A-006 ダッシュボード統計

- Method: `GET`
- Path: `/api/dashboard`

### Response 200

```json
{
  "totalAnswers": 120,
  "correctAnswers": 84,
  "accuracyRate": 70,
  "studyDays": 14,
  "currentStreak": 3,
  "answersLast7Days": 35,
  "weakCategories": [
    {
      "categoryId": "cat_xxx",
      "name": "セキュリティとアクセス",
      "answerCount": 10,
      "accuracyRate": 50
    }
  ]
}
```

## A-007 AI追加解説

- Method: `POST`
- Path: `/api/ai/explain`
- 権限: USER / ADMIN
- レート制限: 10回/10分/ユーザー
- Response: text/event-stream推奨

### Request

```json
{
  "questionId": "question_xxx",
  "answerId": "answer_xxx",
  "userMessage": "なぜ権限セットではなくプロファイルなのですか？"
}
```

### 制約

- answerIdは本人の回答
- questionIdとanswerIdの問題が一致
- userMessage最大1000文字
- システムプロンプトはクライアントから変更不可

## A-101 問題作成

- Method: `POST`
- Path: `/api/admin/questions`
- 権限: ADMIN

### Request

```json
{
  "certificationId": "cert_xxx",
  "categoryId": "cat_xxx",
  "questionText": "問題文",
  "questionType": "SINGLE",
  "correctChoiceCount": 1,
  "difficulty": "MEDIUM",
  "explanation": "解説",
  "sourceUrl": "https://...",
  "sourceNote": null,
  "verifiedAt": "2026-07-17T00:00:00.000Z",
  "status": "DRAFT",
  "choices": [
    {
      "choiceText": "選択肢A",
      "isCorrect": true,
      "explanation": "解説",
      "sortOrder": 1
    }
  ],
  "tags": ["権限", "プロファイル"]
}
```

### Response 201

```json
{
  "id": "question_xxx"
}
```

## A-102 問題更新

- Method: `PUT`
- Path: `/api/admin/questions/{questionId}`
- 権限: ADMIN
- 楽観ロック: version必須

### Request

A-101に加えて:

```json
{
  "version": 3
}
```

### Conflict

DBのversionと不一致なら409。

## A-103 問題アーカイブ

- Method: `DELETE`
- Path: `/api/admin/questions/{questionId}`
- 権限: ADMIN

論理削除し、公開対象から除外する。

## A-104 CSVインポート

- Method: `POST`
- Path: `/api/admin/questions/import`
- 権限: ADMIN
- Content-Type: multipart/form-data
- 最大サイズ: 5MB
- 最大行数: 1000

### Response

```json
{
  "totalRows": 100,
  "successRows": 95,
  "errorRows": 5,
  "errors": [
    {
      "row": 12,
      "field": "correct_choice_count",
      "message": "正解数と正解フラグ数が一致しません。"
    }
  ]
}
```
