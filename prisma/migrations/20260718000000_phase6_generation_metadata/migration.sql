-- CreateEnum
CREATE TYPE "GenerationSource" AS ENUM ('MANUAL', 'AI', 'CSV');

-- AlterTable
ALTER TABLE "Question" ADD COLUMN     "aiModel" TEXT,
ADD COLUMN     "generatedAt" TIMESTAMP(3),
ADD COLUMN     "generationPromptVersion" TEXT,
ADD COLUMN     "generationSource" "GenerationSource" NOT NULL DEFAULT 'MANUAL',
ADD COLUMN     "reviewedAt" TIMESTAMP(3),
ADD COLUMN     "reviewedById" TEXT;
