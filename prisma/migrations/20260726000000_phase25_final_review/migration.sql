CREATE TYPE "FinalReviewDecision" AS ENUM (
  'ACCEPTED',
  'ACCEPTED_WITH_NOTES',
  'NEEDS_REVISION',
  'ON_HOLD',
  'EXCLUDED'
);

CREATE TYPE "FinalReviewBatchStatus" AS ENUM (
  'PLANNED',
  'RUNNING',
  'PAUSED',
  'COMPLETED',
  'FAILED'
);

CREATE TABLE "FinalReviewBatch" (
  "id" TEXT NOT NULL,
  "certificationId" TEXT NOT NULL,
  "createdById" TEXT NOT NULL,
  "status" "FinalReviewBatchStatus" NOT NULL DEFAULT 'PLANNED',
  "targetCount" INTEGER NOT NULL,
  "completedCount" INTEGER NOT NULL DEFAULT 0,
  "maxApiCalls" INTEGER NOT NULL DEFAULT 50,
  "apiCallCount" INTEGER NOT NULL DEFAULT 0,
  "budgetMicrosUsd" INTEGER NOT NULL DEFAULT 3000000,
  "estimatedCostMicrosUsd" INTEGER NOT NULL DEFAULT 0,
  "inputTokens" INTEGER NOT NULL DEFAULT 0,
  "outputTokens" INTEGER NOT NULL DEFAULT 0,
  "totalTokens" INTEGER NOT NULL DEFAULT 0,
  "cachedInputTokens" INTEGER NOT NULL DEFAULT 0,
  "reasoningTokens" INTEGER NOT NULL DEFAULT 0,
  "model" TEXT NOT NULL,
  "promptVersion" TEXT NOT NULL,
  "leaseOwner" TEXT,
  "leaseUntil" TIMESTAMP(3),
  "lastErrorCode" TEXT,
  "startedAt" TIMESTAMP(3),
  "completedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "FinalReviewBatch_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "FinalReviewItem" (
  "id" TEXT NOT NULL,
  "batchId" TEXT NOT NULL,
  "questionId" TEXT NOT NULL,
  "unitNumber" INTEGER NOT NULL,
  "decision" "FinalReviewDecision",
  "score" INTEGER,
  "reasons" JSONB,
  "dimensions" JSONB,
  "reviewedAt" TIMESTAMP(3),
  "sampleDecision" "FinalReviewDecision",
  "sampleReasons" JSONB,
  "sampleAuditedAt" TIMESTAMP(3),
  "sampleMatches" BOOLEAN,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "FinalReviewItem_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "FinalReviewCall" (
  "id" TEXT NOT NULL,
  "batchId" TEXT NOT NULL,
  "unitNumber" INTEGER,
  "callNumber" INTEGER NOT NULL,
  "callType" TEXT NOT NULL,
  "model" TEXT NOT NULL,
  "inputTokens" INTEGER NOT NULL DEFAULT 0,
  "outputTokens" INTEGER NOT NULL DEFAULT 0,
  "totalTokens" INTEGER NOT NULL DEFAULT 0,
  "cachedInputTokens" INTEGER NOT NULL DEFAULT 0,
  "reasoningTokens" INTEGER NOT NULL DEFAULT 0,
  "estimatedCostMicrosUsd" INTEGER NOT NULL DEFAULT 0,
  "responseId" TEXT,
  "succeeded" BOOLEAN NOT NULL,
  "errorCode" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "FinalReviewCall_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "FinalReviewBatch_certificationId_promptVersion_key"
  ON "FinalReviewBatch"("certificationId", "promptVersion");
CREATE INDEX "FinalReviewBatch_status_leaseUntil_idx"
  ON "FinalReviewBatch"("status", "leaseUntil");
CREATE UNIQUE INDEX "FinalReviewItem_questionId_key"
  ON "FinalReviewItem"("questionId");
CREATE UNIQUE INDEX "FinalReviewItem_batchId_unitNumber_questionId_key"
  ON "FinalReviewItem"("batchId", "unitNumber", "questionId");
CREATE INDEX "FinalReviewItem_batchId_decision_idx"
  ON "FinalReviewItem"("batchId", "decision");
CREATE INDEX "FinalReviewItem_batchId_unitNumber_idx"
  ON "FinalReviewItem"("batchId", "unitNumber");
CREATE UNIQUE INDEX "FinalReviewCall_batchId_callNumber_key"
  ON "FinalReviewCall"("batchId", "callNumber");
CREATE INDEX "FinalReviewCall_batchId_createdAt_idx"
  ON "FinalReviewCall"("batchId", "createdAt");

ALTER TABLE "FinalReviewBatch"
  ADD CONSTRAINT "FinalReviewBatch_certificationId_fkey"
  FOREIGN KEY ("certificationId") REFERENCES "Certification"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "FinalReviewBatch"
  ADD CONSTRAINT "FinalReviewBatch_createdById_fkey"
  FOREIGN KEY ("createdById") REFERENCES "User"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "FinalReviewItem"
  ADD CONSTRAINT "FinalReviewItem_batchId_fkey"
  FOREIGN KEY ("batchId") REFERENCES "FinalReviewBatch"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "FinalReviewItem"
  ADD CONSTRAINT "FinalReviewItem_questionId_fkey"
  FOREIGN KEY ("questionId") REFERENCES "Question"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "FinalReviewCall"
  ADD CONSTRAINT "FinalReviewCall_batchId_fkey"
  FOREIGN KEY ("batchId") REFERENCES "FinalReviewBatch"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
