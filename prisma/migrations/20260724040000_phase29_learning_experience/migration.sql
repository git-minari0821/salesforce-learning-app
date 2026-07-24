CREATE TYPE "MockExamMode" AS ENUM ('FULL', 'QUICK', 'WEAK_CATEGORY', 'UNANSWERED', 'LAST_INCORRECT');
CREATE TYPE "QuestionFeedbackReason" AS ENUM ('POSSIBLE_WRONG_ANSWER', 'UNCLEAR_EXPLANATION', 'AMBIGUOUS_QUESTION', 'UNNATURAL_CHOICES', 'POSSIBLY_OUTDATED', 'DUPLICATE', 'OTHER');
CREATE TYPE "QuestionFeedbackStatus" AS ENUM ('PENDING', 'INVESTIGATING', 'RESOLVED', 'REJECTED');

ALTER TABLE "Certification"
  ADD COLUMN "trailheadUrl" TEXT,
  ADD COLUMN "releaseName" TEXT,
  ADD COLUMN "updateMemo" TEXT,
  ADD COLUMN "showUpdateBadge" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "MockExamSession"
  ADD COLUMN "mode" "MockExamMode" NOT NULL DEFAULT 'FULL';

CREATE TABLE "QuestionFeedback" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "questionId" TEXT NOT NULL,
  "reason" "QuestionFeedbackReason" NOT NULL,
  "comment" VARCHAR(500),
  "status" "QuestionFeedbackStatus" NOT NULL DEFAULT 'PENDING',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "QuestionFeedback_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "QuestionFeedback_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "QuestionFeedback_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "Question"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "QuestionFeedbackStatusLog" (
  "id" TEXT NOT NULL,
  "feedbackId" TEXT NOT NULL,
  "actorUserId" TEXT NOT NULL,
  "previousStatus" "QuestionFeedbackStatus" NOT NULL,
  "newStatus" "QuestionFeedbackStatus" NOT NULL,
  "note" VARCHAR(500),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "QuestionFeedbackStatusLog_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "QuestionFeedbackStatusLog_feedbackId_fkey" FOREIGN KEY ("feedbackId") REFERENCES "QuestionFeedback"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "QuestionFeedbackStatusLog_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "QuestionFeedback_userId_questionId_createdAt_idx" ON "QuestionFeedback"("userId", "questionId", "createdAt");
CREATE INDEX "QuestionFeedback_status_createdAt_idx" ON "QuestionFeedback"("status", "createdAt");
CREATE INDEX "QuestionFeedback_questionId_status_idx" ON "QuestionFeedback"("questionId", "status");
CREATE INDEX "QuestionFeedbackStatusLog_feedbackId_createdAt_idx" ON "QuestionFeedbackStatusLog"("feedbackId", "createdAt");
CREATE INDEX "QuestionFeedbackStatusLog_actorUserId_createdAt_idx" ON "QuestionFeedbackStatusLog"("actorUserId", "createdAt");
