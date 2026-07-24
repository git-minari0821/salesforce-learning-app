CREATE TYPE "QuestionManualReviewStatus" AS ENUM (
  'PENDING',
  'ACCEPTED',
  'NEEDS_REVISION',
  'ON_HOLD',
  'EXCLUDED'
);

CREATE TYPE "QuestionAuditActionType" AS ENUM (
  'REVIEW_DECISION_CHANGED',
  'PUBLISHED_FOR_MOCK_EXAM'
);

ALTER TABLE "Question"
ADD COLUMN "manualReviewStatus" "QuestionManualReviewStatus" NOT NULL DEFAULT 'PENDING',
ADD COLUMN "manualReviewNote" TEXT,
ADD COLUMN "manualReviewedAt" TIMESTAMP(3),
ADD COLUMN "manualReviewedById" TEXT;

CREATE TABLE "QuestionPublicationAudit" (
  "id" TEXT NOT NULL,
  "actorUserId" TEXT NOT NULL,
  "questionId" TEXT NOT NULL,
  "actionType" "QuestionAuditActionType" NOT NULL,
  "previousStatus" "QuestionStatus" NOT NULL,
  "newStatus" "QuestionStatus" NOT NULL,
  "previousVerifiedAt" TIMESTAMP(3),
  "newVerifiedAt" TIMESTAMP(3),
  "previousIsMockExamEligible" BOOLEAN NOT NULL,
  "newIsMockExamEligible" BOOLEAN NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "QuestionPublicationAudit_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Question_generationBatchId_manualReviewStatus_idx"
ON "Question"("generationBatchId", "manualReviewStatus");

CREATE INDEX "QuestionPublicationAudit_questionId_createdAt_idx"
ON "QuestionPublicationAudit"("questionId", "createdAt");

CREATE INDEX "QuestionPublicationAudit_actorUserId_createdAt_idx"
ON "QuestionPublicationAudit"("actorUserId", "createdAt");

ALTER TABLE "Question"
ADD CONSTRAINT "Question_manualReviewedById_fkey"
FOREIGN KEY ("manualReviewedById") REFERENCES "User"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "QuestionPublicationAudit"
ADD CONSTRAINT "QuestionPublicationAudit_actorUserId_fkey"
FOREIGN KEY ("actorUserId") REFERENCES "User"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "QuestionPublicationAudit"
ADD CONSTRAINT "QuestionPublicationAudit_questionId_fkey"
FOREIGN KEY ("questionId") REFERENCES "Question"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
