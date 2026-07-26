ALTER TABLE "PracticeSessionQuestion"
ADD COLUMN "choiceOrder" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

ALTER TABLE "MockExamSessionQuestion"
ADD COLUMN "choiceOrder" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
