CREATE TABLE "AiTutorUsage" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "answerId" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "inputTokens" INTEGER NOT NULL DEFAULT 0,
    "outputTokens" INTEGER NOT NULL DEFAULT 0,
    "totalTokens" INTEGER NOT NULL DEFAULT 0,
    "cachedInputTokens" INTEGER NOT NULL DEFAULT 0,
    "reasoningTokens" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AiTutorUsage_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "AiTutorUsage_userId_createdAt_idx" ON "AiTutorUsage"("userId", "createdAt");
CREATE INDEX "AiTutorUsage_createdAt_idx" ON "AiTutorUsage"("createdAt");
ALTER TABLE "AiTutorUsage" ADD CONSTRAINT "AiTutorUsage_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AiTutorUsage" ADD CONSTRAINT "AiTutorUsage_answerId_fkey" FOREIGN KEY ("answerId") REFERENCES "Answer"("id") ON DELETE CASCADE ON UPDATE CASCADE;
