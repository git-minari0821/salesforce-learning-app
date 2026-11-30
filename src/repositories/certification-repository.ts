import { db } from "@/lib/db";

export async function listPublishedCertifications(userId: string) {
  const certifications = await db.certification.findMany({
    where: { isPublished: true, isVisible: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: {
      _count: {
        select: {
          questions: { where: { status: "PUBLISHED", deletedAt: null } },
          categories: { where: { isPublished: true } },
        },
      },
    },
  });
  const answers = await db.answer.findMany({
    where: {
      userId,
      question: { certificationId: { in: certifications.map(({ id }) => id) } },
    },
    select: {
      questionId: true,
      question: { select: { certificationId: true } },
    },
  });
  const answered = new Map<string, Set<string>>();
  for (const answer of answers) {
    const set =
      answered.get(answer.question.certificationId) ?? new Set<string>();
    set.add(answer.questionId);
    answered.set(answer.question.certificationId, set);
  }
  return certifications.map((certification) => ({
    ...certification,
    publishedQuestionCount: certification._count.questions,
    answeredQuestionCount: answered.get(certification.id)?.size ?? 0,
  }));
}

export async function listCertificationPortal(userId?: string) {
  const certifications = await db.certification.findMany({
    where: { isVisible: true, vendor: { isVisible: true } },
    orderBy: [
      { vendor: { sortOrder: "asc" } },
      { sortOrder: "asc" },
      { name: "asc" },
    ],
    include: {
      vendor: { select: { slug: true, name: true, sortOrder: true } },
      _count: {
        select: {
          questions: { where: { status: "PUBLISHED", deletedAt: null } },
          categories: { where: { isPublished: true } },
        },
      },
    },
  });
  const answers = userId
    ? await db.answer.findMany({
        where: {
          userId,
          question: {
            certificationId: { in: certifications.map(({ id }) => id) },
          },
        },
        select: {
          questionId: true,
          question: { select: { certificationId: true } },
        },
      })
    : [];
  const answered = new Map<string, Set<string>>();
  for (const answer of answers) {
    const set =
      answered.get(answer.question.certificationId) ?? new Set<string>();
    set.add(answer.questionId);
    answered.set(answer.question.certificationId, set);
  }
  return certifications.map((certification) => ({
    id: certification.id,
    name: certification.name,
    japaneseName: certification.japaneseName,
    slug: certification.slug,
    description: certification.description,
    category: certification.portalCategory,
    vendorSlug: certification.vendor.slug,
    vendorName: certification.vendor.name,
    vendorSortOrder: certification.vendor.sortOrder,
    officialUrl: certification.officialUrl,
    trailheadUrl: certification.trailheadUrl,
    releaseName: certification.releaseName,
    updateMemo: certification.updateMemo,
    showUpdateBadge: certification.showUpdateBadge,
    outlineVerifiedAt: certification.outlineVerifiedAt?.toISOString() ?? null,
    isPublished: certification.isPublished,
    mockExamEnabled: certification.mockExamEnabled,
    updatedAt: certification.updatedAt.toISOString(),
    publishedQuestionCount: certification._count.questions,
    answeredQuestionCount: answered.get(certification.id)?.size ?? 0,
    examQuestionCount: certification.examQuestionCount,
    examDurationMinutes: certification.examDurationMinutes,
    passingScorePercent: certification.passingScorePercent,
    difficultyLevel: certification.difficultyLevel,
    recommendedStudyHoursMin: certification.recommendedStudyHoursMin,
    recommendedStudyHoursMax: certification.recommendedStudyHoursMax,
    prerequisiteText: certification.prerequisiteText,
    categoryCount: certification._count.categories,
  }));
}

export async function getPublishedCertificationDetail(
  id: string,
  userId?: string,
) {
  const certification = await db.certification.findFirst({
    where: { id, isPublished: true, isVisible: true },
    include: {
      _count: {
        select: {
          questions: { where: { status: "PUBLISHED", deletedAt: null } },
        },
      },
      categories: {
        where: { isPublished: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        include: {
          _count: {
            select: {
              questions: { where: { status: "PUBLISHED", deletedAt: null } },
            },
          },
        },
      },
    },
  });
  if (!certification) return null;
  const answers = userId
    ? await db.answer.findMany({
        where: { userId, question: { certificationId: id } },
        select: {
          isCorrect: true,
          questionId: true,
          question: { select: { categoryId: true } },
        },
      })
    : [];
  return {
    ...certification,
    publishedQuestionCount: certification._count.questions,
    answeredQuestionCount: new Set(answers.map(({ questionId }) => questionId))
      .size,
    categories: certification.categories.map((category) => {
      const categoryAnswers = answers.filter(
        ({ question }) => question.categoryId === category.id,
      );
      const correct = categoryAnswers.filter(
        ({ isCorrect }) => isCorrect,
      ).length;
      return {
        ...category,
        publishedQuestionCount: category._count.questions,
        answerCount: categoryAnswers.length,
        accuracy: categoryAnswers.length
          ? Math.round((correct / categoryAnswers.length) * 100)
          : null,
      };
    }),
  };
}
