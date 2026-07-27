ALTER TABLE "Certification"
  ADD COLUMN "isVisible" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "availabilityStatus" TEXT NOT NULL DEFAULT 'CURRENT',
  ADD COLUMN "retirementStatus" TEXT;

UPDATE "Certification"
SET
  "isVisible" = false,
  "availabilityStatus" = 'RETIRED',
  "retirementStatus" = 'RETIRED_2026_02_02'
WHERE "slug" = 'salesforce-certified-ai-associate';

UPDATE "Certification"
SET
  "isVisible" = false,
  "availabilityStatus" = 'COMPOSITE_CREDENTIAL'
WHERE "slug" IN (
  'salesforce-certified-application-architect',
  'salesforce-certified-system-architect'
);

UPDATE "Certification"
SET
  "isVisible" = false,
  "availabilityStatus" = 'NON_MULTIPLE_CHOICE'
WHERE "slug" = 'salesforce-certified-technical-architect';

CREATE INDEX "Certification_isVisible_sortOrder_idx"
  ON "Certification"("isVisible", "sortOrder");
