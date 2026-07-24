-- Phase 23 enables mock exams for the two additional certifications.
-- This migration is non-destructive and does not touch questions or categories.
UPDATE "Certification"
SET
  "examQuestionCount" = 60,
  "examDurationMinutes" = 105,
  "passingScorePercent" = 63,
  "mockExamEnabled" = true,
  "updatedAt" = CURRENT_TIMESTAMP
WHERE "slug" = 'salesforce-certified-platform-app-builder';

UPDATE "Certification"
SET
  "examQuestionCount" = 60,
  "examDurationMinutes" = 105,
  "passingScorePercent" = 68,
  "mockExamEnabled" = true,
  "updatedAt" = CURRENT_TIMESTAMP
WHERE "slug" = 'salesforce-certified-platform-developer-i';
