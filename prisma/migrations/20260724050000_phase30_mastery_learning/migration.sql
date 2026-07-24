CREATE TYPE "PracticeMode" AS ENUM ('STANDARD', 'MASTER_UNTIL_CORRECT');

ALTER TABLE "PracticeSession"
  ADD COLUMN "mode" "PracticeMode" NOT NULL DEFAULT 'STANDARD',
  ADD COLUMN "currentRound" INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN "initialQuestionCount" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "totalAnswerCount" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "version" INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN "masteryGroupId" TEXT;

CREATE INDEX "PracticeSession_masteryGroupId_currentRound_idx" ON "PracticeSession"("masteryGroupId", "currentRound");

CREATE TABLE "UserLearningGoal" (
  "userId" TEXT NOT NULL,
  "enabled" BOOLEAN NOT NULL DEFAULT true,
  "dailyQuestionTarget" INTEGER NOT NULL DEFAULT 10,
  "dailyMinutesTarget" INTEGER,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "UserLearningGoal_pkey" PRIMARY KEY ("userId"),
  CONSTRAINT "UserLearningGoal_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
