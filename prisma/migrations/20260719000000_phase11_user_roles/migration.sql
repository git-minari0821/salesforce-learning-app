ALTER TYPE "UserRole" ADD VALUE IF NOT EXISTS 'EDITOR';

CREATE TYPE "UserAuditActionType" AS ENUM ('ROLE_CHANGED', 'USER_DISABLED', 'USER_ENABLED', 'ADMIN_PROMOTED', 'ADMIN_DEMOTED');

ALTER TABLE "User"
ADD COLUMN "isActive" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "lastLoginAt" TIMESTAMP(3),
ADD COLUMN "version" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN "updatedById" TEXT;

CREATE TABLE "UserRoleChangeLog" (
  "id" TEXT NOT NULL,
  "actorUserId" TEXT NOT NULL,
  "targetUserId" TEXT NOT NULL,
  "actionType" "UserAuditActionType" NOT NULL,
  "previousRole" "UserRole" NOT NULL,
  "newRole" "UserRole" NOT NULL,
  "previousIsActive" BOOLEAN NOT NULL,
  "newIsActive" BOOLEAN NOT NULL,
  "note" TEXT,
  "requestId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "UserRoleChangeLog_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "UserRoleChangeLog_targetUserId_createdAt_idx" ON "UserRoleChangeLog"("targetUserId", "createdAt");
CREATE INDEX "UserRoleChangeLog_actorUserId_createdAt_idx" ON "UserRoleChangeLog"("actorUserId", "createdAt");
ALTER TABLE "User" ADD CONSTRAINT "User_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "UserRoleChangeLog" ADD CONSTRAINT "UserRoleChangeLog_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "UserRoleChangeLog" ADD CONSTRAINT "UserRoleChangeLog_targetUserId_fkey" FOREIGN KEY ("targetUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
