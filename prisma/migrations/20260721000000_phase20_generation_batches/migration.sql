CREATE TYPE "GenerationBatchStatus" AS ENUM ('PLANNED', 'RUNNING', 'PAUSED', 'COMPLETED', 'FAILED');
CREATE TYPE "GenerationUnitStatus" AS ENUM ('PENDING', 'GENERATING', 'REVIEWING', 'COMPLETED', 'PAUSED', 'FAILED');
CREATE TYPE "GenerationCallType" AS ENUM ('GENERATE', 'REVIEW');
CREATE TYPE "AiQualityReviewStatus" AS ENUM ('NOT_REVIEWED', 'PASSED', 'REJECTED');

ALTER TABLE "Question"
  ADD COLUMN "generationBatchId" TEXT,
  ADD COLUMN "generationBatchNumber" INTEGER,
  ADD COLUMN "qualityScore" INTEGER,
  ADD COLUMN "aiQualityReviewStatus" "AiQualityReviewStatus" NOT NULL DEFAULT 'NOT_REVIEWED';

CREATE TABLE "QuestionGenerationBatch" (
  "id" TEXT NOT NULL,
  "certificationId" TEXT NOT NULL,
  "createdById" TEXT NOT NULL,
  "status" "GenerationBatchStatus" NOT NULL DEFAULT 'PLANNED',
  "targetCount" INTEGER NOT NULL,
  "acceptedCount" INTEGER NOT NULL DEFAULT 0,
  "rejectedCount" INTEGER NOT NULL DEFAULT 0,
  "duplicateCount" INTEGER NOT NULL DEFAULT 0,
  "supplementCount" INTEGER NOT NULL DEFAULT 0,
  "maxApiCalls" INTEGER NOT NULL,
  "apiCallCount" INTEGER NOT NULL DEFAULT 0,
  "budgetMicrosUsd" INTEGER NOT NULL,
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
  "version" INTEGER NOT NULL DEFAULT 1,
  "startedAt" TIMESTAMP(3),
  "completedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "QuestionGenerationBatch_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "QuestionGenerationUnit" (
  "id" TEXT NOT NULL,
  "batchId" TEXT NOT NULL,
  "batchNumber" INTEGER NOT NULL,
  "status" "GenerationUnitStatus" NOT NULL DEFAULT 'PENDING',
  "plan" JSONB NOT NULL,
  "generatedPayload" JSONB,
  "reviewPayload" JSONB,
  "acceptedCount" INTEGER NOT NULL DEFAULT 0,
  "rejectedCount" INTEGER NOT NULL DEFAULT 0,
  "duplicateCount" INTEGER NOT NULL DEFAULT 0,
  "attempt" INTEGER NOT NULL DEFAULT 0,
  "lastErrorCode" TEXT,
  "categoryId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "QuestionGenerationUnit_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "QuestionGenerationCall" (
  "id" TEXT NOT NULL,
  "batchId" TEXT NOT NULL,
  "unitId" TEXT,
  "callNumber" INTEGER NOT NULL,
  "callType" "GenerationCallType" NOT NULL,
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
  CONSTRAINT "QuestionGenerationCall_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "QuestionGenerationUnit_batchId_batchNumber_key" ON "QuestionGenerationUnit"("batchId", "batchNumber");
CREATE INDEX "QuestionGenerationUnit_batchId_status_idx" ON "QuestionGenerationUnit"("batchId", "status");
CREATE UNIQUE INDEX "QuestionGenerationCall_batchId_callNumber_key" ON "QuestionGenerationCall"("batchId", "callNumber");
CREATE INDEX "QuestionGenerationCall_batchId_createdAt_idx" ON "QuestionGenerationCall"("batchId", "createdAt");
CREATE INDEX "QuestionGenerationBatch_certificationId_createdAt_idx" ON "QuestionGenerationBatch"("certificationId", "createdAt");
CREATE INDEX "QuestionGenerationBatch_status_leaseUntil_idx" ON "QuestionGenerationBatch"("status", "leaseUntil");
CREATE INDEX "Question_generationBatchId_generationBatchNumber_idx" ON "Question"("generationBatchId", "generationBatchNumber");

ALTER TABLE "QuestionGenerationBatch" ADD CONSTRAINT "QuestionGenerationBatch_certificationId_fkey" FOREIGN KEY ("certificationId") REFERENCES "Certification"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "QuestionGenerationBatch" ADD CONSTRAINT "QuestionGenerationBatch_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "QuestionGenerationUnit" ADD CONSTRAINT "QuestionGenerationUnit_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "QuestionGenerationBatch"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "QuestionGenerationUnit" ADD CONSTRAINT "QuestionGenerationUnit_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "QuestionGenerationCall" ADD CONSTRAINT "QuestionGenerationCall_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "QuestionGenerationBatch"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Question" ADD CONSTRAINT "Question_generationBatchId_fkey" FOREIGN KEY ("generationBatchId") REFERENCES "QuestionGenerationBatch"("id") ON DELETE SET NULL ON UPDATE CASCADE;
