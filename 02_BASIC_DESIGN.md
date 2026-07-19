# 基本設計書

## 1. システム構成

```text
[Browser]
   |
   v
[Next.js / Vercel]
   |-- Auth.js
   |-- Server Components
   |-- Server Actions
   |-- Route Handlers
   |
   +--> [PostgreSQL / Supabase]
   |
   +--> [OpenAI API]
```

## 2. アーキテクチャ方針

- App Routerを使用する
- 読み取り中心画面はServer Componentを優先する
- フォーム操作はServer Actionsを優先する
- 外部から利用される可能性がある処理、ストリーミング、CSVはRoute Handlerとする
- DBアクセスはRepository層へ集約する
- 業務ルールはService層へ集約する
- UIからPrismaを直接呼び出さない
- 認証・認可をページとサーバー処理の両方で確認する

## 3. 推奨ディレクトリ構成

```text
src/
  app/
    (auth)/
      login/
    (user)/
      dashboard/
      certifications/
      practice/
      review/
      favorites/
      history/
    admin/
      certifications/
      categories/
      questions/
      imports/
    api/
      ai/
      exports/
    layout.tsx
    page.tsx
  components/
    ui/
    layout/
    practice/
    dashboard/
    admin/
  features/
    auth/
    certifications/
    categories/
    questions/
    practice/
    history/
    favorites/
    ai/
    admin/
  lib/
    auth.ts
    db.ts
    env.ts
    logger.ts
    rate-limit.ts
    permissions.ts
  repositories/
  services/
  schemas/
  types/
  generated/
prisma/
  schema.prisma
  seed.ts
tests/
  unit/
  integration/
  e2e/
```

## 4. 画面遷移

```text
/
  ├─ 未認証 -> /login
  └─ 認証済 -> /dashboard

/login
  └─ /dashboard

/dashboard
  ├─ /certifications
  ├─ /review
  ├─ /favorites
  └─ /history

/certifications/[certificationId]
  └─ /practice/setup?certificationId=...

/practice/setup
  └─ /practice/session/[sessionId]

/practice/session/[sessionId]
  ├─ 次の問題
  └─ /practice/result/[sessionId]

/admin
  ├─ /admin/questions
  ├─ /admin/categories
  └─ /admin/certifications
```

## 5. 認証・認可

### 5.1 認証方式

MVPでは以下のいずれかを採用する。

- Google OAuth
- メールマジックリンク

Auth.jsのPrisma Adapterを使用する。

### 5.2 ロール

| ロール | 権限                |
| ------ | ------------------- |
| USER   | 学習機能            |
| ADMIN  | 学習機能 + 管理機能 |

### 5.3 認可方針

- `/admin/**` はMiddlewareだけでなく各Server Action/APIでもADMIN判定する
- ユーザーは自身の履歴、セッション、お気に入りのみ閲覧・更新できる
- IDを受け取る処理は所有者チェックを必ず行う

## 6. 問題演習方式

### 6.1 セッション

演習開始時にPracticeSessionを作成する。

保持情報:

- ユーザー
- 資格
- カテゴリ条件
- 出題件数
- 出題モード
- 問題IDの順序
- 現在位置
- 開始時刻
- 完了時刻

### 6.2 回答

- 1問題につき、1セッション内では1回答
- 回答時に選択肢IDを保存
- 正解判定はサーバー側で実施
- 正解選択肢IDは回答前にクライアントへ返さない
- 回答後に正解選択肢と解説を返す

### 6.3 判定ルール

単一選択:

- 選択数が1
- 正解選択肢と一致

複数選択:

- 選択数が指定正解数と一致
- 選択集合が正解集合と完全一致
- 部分点なし

## 7. 統計

### 7.1 基本指標

- 総回答数
- 正解数
- 正答率
- 学習日数
- 連続学習日数
- カテゴリ別正答率
- 直近7日回答数

### 7.2 苦手カテゴリ

次の条件を満たすカテゴリを苦手候補とする。

- 直近50回答または直近90日を対象
- 回答数5件以上
- 正答率70%未満
- 正答率の低い順に最大3件

## 8. UI方針

- モバイルファースト
- shadcn/uiを使用
- 問題文は読みやすい行幅に制限
- 選択肢全体をクリック可能にする
- 色だけに依存せず、アイコン・文言でも正誤を示す
- 回答送信前に選択数を表示する
- ローディング、空状態、エラー状態を必ず実装する
