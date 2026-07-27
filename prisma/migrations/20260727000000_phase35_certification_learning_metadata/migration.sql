ALTER TABLE "Certification"
  ADD COLUMN "difficultyLevel" INTEGER,
  ADD COLUMN "recommendedStudyHoursMin" INTEGER,
  ADD COLUMN "recommendedStudyHoursMax" INTEGER,
  ADD COLUMN "prerequisiteText" TEXT;

ALTER TABLE "Certification"
  ADD CONSTRAINT "Certification_difficultyLevel_check"
    CHECK ("difficultyLevel" IS NULL OR "difficultyLevel" BETWEEN 1 AND 5),
  ADD CONSTRAINT "Certification_recommendedStudyHours_check"
    CHECK (
      ("recommendedStudyHoursMin" IS NULL AND "recommendedStudyHoursMax" IS NULL)
      OR (
        "recommendedStudyHoursMin" >= 1
        AND "recommendedStudyHoursMax" >= "recommendedStudyHoursMin"
      )
    );
