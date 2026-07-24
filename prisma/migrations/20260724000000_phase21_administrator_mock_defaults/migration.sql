-- Phase21 sets mock-exam defaults only for the existing Administrator master.
-- No other certification or question data is changed.
UPDATE "Certification"
SET
  "examQuestionCount" = 60,
  "examDurationMinutes" = 105,
  "passingScorePercent" = 65,
  "mockExamEnabled" = true
WHERE "slug" = 'salesforce-certified-administrator';
