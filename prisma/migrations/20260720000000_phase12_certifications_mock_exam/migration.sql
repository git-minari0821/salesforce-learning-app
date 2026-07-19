CREATE TYPE "MockExamSessionStatus" AS ENUM ('IN_PROGRESS', 'SUBMITTED', 'AUTO_SUBMITTED', 'ABANDONED');
ALTER TYPE "PracticeTarget" ADD VALUE IF NOT EXISTS 'SELECTED';

ALTER TABLE "Certification"
ADD COLUMN "examDurationMinutes" INTEGER,
ADD COLUMN "examQuestionCount" INTEGER,
ADD COLUMN "passingScorePercent" INTEGER,
ADD COLUMN "officialUrl" TEXT,
ADD COLUMN "outlineVerifiedAt" TIMESTAMP(3),
ADD COLUMN "mockExamEnabled" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "Category"
ADD COLUMN "examWeightPercent" INTEGER,
ADD COLUMN "outlineVerifiedAt" TIMESTAMP(3);

ALTER TABLE "Question"
ADD COLUMN "isMockExamEligible" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "mockExamWeight" INTEGER NOT NULL DEFAULT 1;

CREATE TABLE "MockExamSession" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "certificationId" TEXT NOT NULL,
  "status" "MockExamSessionStatus" NOT NULL DEFAULT 'IN_PROGRESS',
  "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "submittedAt" TIMESTAMP(3),
  "questionCount" INTEGER NOT NULL,
  "durationMinutes" INTEGER NOT NULL,
  "passingScorePercent" INTEGER NOT NULL,
  "score" DOUBLE PRECISION,
  "correctCount" INTEGER,
  "unansweredCount" INTEGER,
  "elapsedSeconds" INTEGER,
  "version" INTEGER NOT NULL DEFAULT 1,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "MockExamSession_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "MockExamSessionQuestion" (
  "id" TEXT NOT NULL,
  "mockExamSessionId" TEXT NOT NULL,
  "questionId" TEXT NOT NULL,
  "position" INTEGER NOT NULL,
  "isMarked" BOOLEAN NOT NULL DEFAULT false,
  CONSTRAINT "MockExamSessionQuestion_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "MockExamAnswer" (
  "id" TEXT NOT NULL,
  "mockExamSessionQuestionId" TEXT NOT NULL,
  "isCorrect" BOOLEAN,
  "savedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "MockExamAnswer_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "MockExamAnswerSelectedChoice" (
  "mockExamAnswerId" TEXT NOT NULL,
  "choiceId" TEXT NOT NULL,
  CONSTRAINT "MockExamAnswerSelectedChoice_pkey" PRIMARY KEY ("mockExamAnswerId", "choiceId")
);

CREATE INDEX "MockExamSession_userId_status_idx" ON "MockExamSession"("userId", "status");
CREATE INDEX "MockExamSession_userId_startedAt_idx" ON "MockExamSession"("userId", "startedAt");
CREATE INDEX "MockExamSession_certificationId_startedAt_idx" ON "MockExamSession"("certificationId", "startedAt");
CREATE UNIQUE INDEX "MockExamSessionQuestion_mockExamSessionId_position_key" ON "MockExamSessionQuestion"("mockExamSessionId", "position");
CREATE UNIQUE INDEX "MockExamSessionQuestion_mockExamSessionId_questionId_key" ON "MockExamSessionQuestion"("mockExamSessionId", "questionId");
CREATE INDEX "MockExamSessionQuestion_questionId_idx" ON "MockExamSessionQuestion"("questionId");
CREATE UNIQUE INDEX "MockExamAnswer_mockExamSessionQuestionId_key" ON "MockExamAnswer"("mockExamSessionQuestionId");
CREATE INDEX "MockExamAnswerSelectedChoice_choiceId_idx" ON "MockExamAnswerSelectedChoice"("choiceId");

ALTER TABLE "MockExamSession" ADD CONSTRAINT "MockExamSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MockExamSession" ADD CONSTRAINT "MockExamSession_certificationId_fkey" FOREIGN KEY ("certificationId") REFERENCES "Certification"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "MockExamSessionQuestion" ADD CONSTRAINT "MockExamSessionQuestion_mockExamSessionId_fkey" FOREIGN KEY ("mockExamSessionId") REFERENCES "MockExamSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MockExamSessionQuestion" ADD CONSTRAINT "MockExamSessionQuestion_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "Question"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "MockExamAnswer" ADD CONSTRAINT "MockExamAnswer_mockExamSessionQuestionId_fkey" FOREIGN KEY ("mockExamSessionQuestionId") REFERENCES "MockExamSessionQuestion"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MockExamAnswerSelectedChoice" ADD CONSTRAINT "MockExamAnswerSelectedChoice_mockExamAnswerId_fkey" FOREIGN KEY ("mockExamAnswerId") REFERENCES "MockExamAnswer"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MockExamAnswerSelectedChoice" ADD CONSTRAINT "MockExamAnswerSelectedChoice_choiceId_fkey" FOREIGN KEY ("choiceId") REFERENCES "Choice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
