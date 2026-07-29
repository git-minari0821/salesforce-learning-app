CREATE TYPE "ContactInquiryCategory" AS ENUM ('SERVICE_USAGE', 'CONTENT_FEEDBACK', 'BILLING', 'BUG', 'CORPORATE_TRAINING', 'OTHER');
CREATE TYPE "ContactInquiryStatus" AS ENUM ('NEW', 'IN_PROGRESS', 'WAITING_FOR_USER', 'RESOLVED', 'CLOSED', 'SPAM');
CREATE TYPE "ContactInquiryPriority" AS ENUM ('LOW', 'NORMAL', 'HIGH', 'URGENT');
CREATE TYPE "ContactSenderType" AS ENUM ('USER', 'ADMIN', 'SYSTEM');

ALTER TABLE "QuestionFeedback" ADD COLUMN "answerId" TEXT;

CREATE TABLE "ContactInquiry" (
  "id" TEXT NOT NULL,
  "referenceNumber" VARCHAR(32) NOT NULL,
  "userId" TEXT,
  "name" VARCHAR(100) NOT NULL,
  "email" VARCHAR(254) NOT NULL,
  "category" "ContactInquiryCategory" NOT NULL,
  "subject" VARCHAR(200) NOT NULL,
  "body" VARCHAR(5000) NOT NULL,
  "status" "ContactInquiryStatus" NOT NULL DEFAULT 'NEW',
  "priority" "ContactInquiryPriority" NOT NULL DEFAULT 'NORMAL',
  "assignedAdminId" TEXT,
  "lastRepliedAt" TIMESTAMP(3),
  "resolvedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ContactInquiry_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ContactInquiryMessage" (
  "id" TEXT NOT NULL,
  "inquiryId" TEXT NOT NULL,
  "senderType" "ContactSenderType" NOT NULL,
  "senderUserId" TEXT,
  "body" VARCHAR(5000) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ContactInquiryMessage_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ContactInquiryAuditLog" (
  "id" TEXT NOT NULL,
  "inquiryId" TEXT NOT NULL,
  "actorUserId" TEXT,
  "action" VARCHAR(100) NOT NULL,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ContactInquiryAuditLog_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "BetaApplication" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "purpose" VARCHAR(1000) NOT NULL,
  "plannedCertification" VARCHAR(200) NOT NULL,
  "canProvideFeedback" BOOLEAN NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "BetaApplication_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ContactInquiry_referenceNumber_key" ON "ContactInquiry"("referenceNumber");
CREATE INDEX "ContactInquiry_userId_createdAt_idx" ON "ContactInquiry"("userId", "createdAt");
CREATE INDEX "ContactInquiry_status_createdAt_idx" ON "ContactInquiry"("status", "createdAt");
CREATE INDEX "ContactInquiry_category_createdAt_idx" ON "ContactInquiry"("category", "createdAt");
CREATE INDEX "ContactInquiry_assignedAdminId_status_idx" ON "ContactInquiry"("assignedAdminId", "status");
CREATE INDEX "ContactInquiryMessage_inquiryId_createdAt_idx" ON "ContactInquiryMessage"("inquiryId", "createdAt");
CREATE INDEX "ContactInquiryAuditLog_inquiryId_createdAt_idx" ON "ContactInquiryAuditLog"("inquiryId", "createdAt");
CREATE INDEX "ContactInquiryAuditLog_actorUserId_createdAt_idx" ON "ContactInquiryAuditLog"("actorUserId", "createdAt");
CREATE UNIQUE INDEX "BetaApplication_userId_key" ON "BetaApplication"("userId");
CREATE INDEX "QuestionFeedback_answerId_idx" ON "QuestionFeedback"("answerId");

ALTER TABLE "QuestionFeedback" ADD CONSTRAINT "QuestionFeedback_answerId_fkey" FOREIGN KEY ("answerId") REFERENCES "Answer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ContactInquiry" ADD CONSTRAINT "ContactInquiry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ContactInquiry" ADD CONSTRAINT "ContactInquiry_assignedAdminId_fkey" FOREIGN KEY ("assignedAdminId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ContactInquiryMessage" ADD CONSTRAINT "ContactInquiryMessage_inquiryId_fkey" FOREIGN KEY ("inquiryId") REFERENCES "ContactInquiry"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ContactInquiryMessage" ADD CONSTRAINT "ContactInquiryMessage_senderUserId_fkey" FOREIGN KEY ("senderUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ContactInquiryAuditLog" ADD CONSTRAINT "ContactInquiryAuditLog_inquiryId_fkey" FOREIGN KEY ("inquiryId") REFERENCES "ContactInquiry"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ContactInquiryAuditLog" ADD CONSTRAINT "ContactInquiryAuditLog_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "BetaApplication" ADD CONSTRAINT "BetaApplication_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
