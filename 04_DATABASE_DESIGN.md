# データベース設計書

## 1. ER概要

```text
User 1---N PracticeSession
User 1---N Answer
User 1---N FavoriteQuestion

Certification 1---N Category
Certification 1---N Question
Category 1---N Question
Question 1---N Choice

PracticeSession 1---N PracticeSessionQuestion
PracticeSessionQuestion 1---0..1 Answer
Answer N---N Choice (AnswerSelectedChoice)
```

## 2. Enum

```prisma
enum UserRole {
  USER
  ADMIN
}

enum QuestionType {
  SINGLE
  MULTIPLE
}

enum Difficulty {
  EASY
  MEDIUM
  HARD
}

enum QuestionStatus {
  DRAFT
  IN_REVIEW
  PUBLISHED
  ARCHIVED
}

enum PracticeTarget {
  ALL
  UNANSWERED
  INCORRECT
  FAVORITE
}

enum PracticeOrder {
  RANDOM
  SEQUENTIAL
}

enum PracticeSessionStatus {
  IN_PROGRESS
  COMPLETED
  ABANDONED
}
```

## 3. Prismaモデル案

```prisma
model User {
  id                String             @id @default(cuid())
  name              String?
  email             String?            @unique
  emailVerified     DateTime?
  image             String?
  role              UserRole           @default(USER)
  accounts          Account[]
  sessions          Session[]
  practiceSessions  PracticeSession[]
  answers           Answer[]
  favorites         FavoriteQuestion[]
  createdAt         DateTime           @default(now())
  updatedAt         DateTime           @updatedAt
}

model Certification {
  id          String      @id @default(cuid())
  slug        String      @unique
  name        String
  description String?
  isPublished Boolean     @default(false)
  sortOrder   Int         @default(0)
  categories  Category[]
  questions   Question[]
  sessions    PracticeSession[]
  createdAt   DateTime    @default(now())
  updatedAt   DateTime    @updatedAt
}

model Category {
  id              String        @id @default(cuid())
  certificationId String
  slug            String
  name            String
  description     String?
  sortOrder       Int           @default(0)
  isPublished     Boolean       @default(true)
  certification   Certification @relation(fields: [certificationId], references: [id], onDelete: Restrict)
  questions       Question[]
  createdAt       DateTime      @default(now())
  updatedAt       DateTime      @updatedAt

  @@unique([certificationId, slug])
  @@index([certificationId, sortOrder])
}

model Question {
  id                 String         @id @default(cuid())
  certificationId    String
  categoryId         String
  questionText       String         @db.Text
  questionType       QuestionType
  correctChoiceCount Int
  difficulty         Difficulty     @default(MEDIUM)
  explanation        String         @db.Text
  sourceUrl          String?
  sourceNote         String?
  verifiedAt         DateTime?
  status             QuestionStatus @default(DRAFT)
  version            Int            @default(1)
  createdById        String?
  updatedById        String?
  deletedAt          DateTime?
  certification      Certification  @relation(fields: [certificationId], references: [id], onDelete: Restrict)
  category           Category       @relation(fields: [categoryId], references: [id], onDelete: Restrict)
  choices            Choice[]
  sessionQuestions   PracticeSessionQuestion[]
  answers            Answer[]
  favorites          FavoriteQuestion[]
  tags               QuestionTag[]
  createdAt          DateTime       @default(now())
  updatedAt          DateTime       @updatedAt

  @@index([certificationId, status])
  @@index([categoryId, status])
  @@index([verifiedAt])
}

model Choice {
  id          String   @id @default(cuid())
  questionId  String
  choiceText  String   @db.Text
  isCorrect   Boolean  @default(false)
  explanation String?  @db.Text
  sortOrder   Int
  question    Question @relation(fields: [questionId], references: [id], onDelete: Cascade)
  selectedBy  AnswerSelectedChoice[]
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@unique([questionId, sortOrder])
  @@index([questionId])
}

model PracticeSession {
  id                String                @id @default(cuid())
  userId            String
  certificationId   String
  target            PracticeTarget
  order             PracticeOrder
  requestedCount    Int
  currentIndex      Int                   @default(0)
  status            PracticeSessionStatus @default(IN_PROGRESS)
  startedAt         DateTime              @default(now())
  completedAt       DateTime?
  user              User                  @relation(fields: [userId], references: [id], onDelete: Cascade)
  certification     Certification         @relation(fields: [certificationId], references: [id], onDelete: Restrict)
  questions         PracticeSessionQuestion[]
  categoryFilters   PracticeSessionCategory[]
  createdAt         DateTime              @default(now())
  updatedAt         DateTime              @updatedAt

  @@index([userId, status])
  @@index([userId, startedAt])
}

model PracticeSessionCategory {
  practiceSessionId String
  categoryId        String
  practiceSession   PracticeSession @relation(fields: [practiceSessionId], references: [id], onDelete: Cascade)
  category          Category        @relation(fields: [categoryId], references: [id], onDelete: Restrict)

  @@id([practiceSessionId, categoryId])
}

model PracticeSessionQuestion {
  id                String          @id @default(cuid())
  practiceSessionId String
  questionId        String
  position          Int
  practiceSession   PracticeSession @relation(fields: [practiceSessionId], references: [id], onDelete: Cascade)
  question          Question        @relation(fields: [questionId], references: [id], onDelete: Restrict)
  answer            Answer?

  @@unique([practiceSessionId, position])
  @@unique([practiceSessionId, questionId])
  @@index([questionId])
}

model Answer {
  id                        String                  @id @default(cuid())
  userId                    String
  questionId                String
  practiceSessionQuestionId String                  @unique
  isCorrect                 Boolean
  responseTimeMs            Int?
  answeredAt                DateTime                @default(now())
  user                      User                    @relation(fields: [userId], references: [id], onDelete: Cascade)
  question                  Question                @relation(fields: [questionId], references: [id], onDelete: Restrict)
  practiceSessionQuestion   PracticeSessionQuestion @relation(fields: [practiceSessionQuestionId], references: [id], onDelete: Cascade)
  selectedChoices           AnswerSelectedChoice[]

  @@index([userId, answeredAt])
  @@index([userId, questionId])
  @@index([questionId, isCorrect])
}

model AnswerSelectedChoice {
  answerId String
  choiceId String
  answer   Answer @relation(fields: [answerId], references: [id], onDelete: Cascade)
  choice   Choice @relation(fields: [choiceId], references: [id], onDelete: Restrict)

  @@id([answerId, choiceId])
}

model FavoriteQuestion {
  userId     String
  questionId String
  user       User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  question   Question @relation(fields: [questionId], references: [id], onDelete: Cascade)
  createdAt  DateTime @default(now())

  @@id([userId, questionId])
  @@index([userId, createdAt])
}

model Tag {
  id        String        @id @default(cuid())
  name      String        @unique
  questions QuestionTag[]
  createdAt DateTime      @default(now())
}

model QuestionTag {
  questionId String
  tagId      String
  question   Question @relation(fields: [questionId], references: [id], onDelete: Cascade)
  tag        Tag      @relation(fields: [tagId], references: [id], onDelete: Cascade)

  @@id([questionId, tagId])
}
```

Auth.js用の`Account`、`Session`、`VerificationToken`モデルは公式Adapter仕様に従って追加する。

## 4. DB制約

Prismaだけで表現できない業務制約はService層で検証する。

- SINGLEの正解数は1
- MULTIPLEの正解数は2以上
- correctChoiceCountとisCorrect=true件数の一致
- Question.certificationIdとCategory.certificationIdの一致
- 公開問題は削除済みでない
- 回答対象選択肢が対象問題に属する
- PracticeSessionQuestionのユーザーとAnswer.userIdが一致する

## 5. 論理削除

Questionのみ`deletedAt`を使用する。

一般検索条件:

```text
deletedAt IS NULL
AND status = PUBLISHED
```

管理画面では削除済みを標準非表示とし、必要に応じて復元できる設計にする。

## 6. インデックス方針

主要検索:

- 公開問題の資格・カテゴリ検索
- ユーザー別回答履歴
- ユーザー別セッション
- 問題別集計
- 最終確認日による要更新抽出

大量データ化後はAnswerの月単位パーティションを検討するが、MVPでは不要。
