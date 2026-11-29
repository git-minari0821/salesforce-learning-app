-- Phase C: 資格にベンダー次元を追加する（追加のみ・既存データは保持）。
-- 既存の全資格は Salesforce ベンダーへ一括で紐付ける。

CREATE TABLE "Vendor" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isVisible" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Vendor_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Vendor_slug_key" ON "Vendor"("slug");

INSERT INTO "Vendor" ("id", "slug", "name", "sortOrder", "isVisible", "updatedAt")
VALUES ('vendor_salesforce', 'salesforce', 'Salesforce', 10, true, CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;

ALTER TABLE "Certification" ADD COLUMN "vendorId" TEXT NOT NULL DEFAULT 'vendor_salesforce';

CREATE INDEX "Certification_vendorId_sortOrder_idx" ON "Certification"("vendorId", "sortOrder");

ALTER TABLE "Certification" ADD CONSTRAINT "Certification_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES "Vendor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
