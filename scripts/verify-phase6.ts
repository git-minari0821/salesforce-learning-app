import "dotenv/config";
import { db } from "../src/lib/db";
import { questionInputSchema } from "../src/schemas/admin";
import {
  AdminServiceError,
  archiveAdminQuestion,
  createAdminQuestion,
  deleteCategory,
  deleteCertification,
  getAdminDashboard,
  getAdminQuestion,
  listAdminQuestions,
  saveCategory,
  saveCertification,
  updateAdminQuestion,
} from "../src/services/admin-service";

async function expectCode(action: () => Promise<unknown>, code: string) {
  try {
    await action();
    throw new Error(`Expected ${code}`);
  } catch (error) {
    if (!(error instanceof AdminServiceError) || error.code !== code)
      throw error;
  }
}
async function main() {
  const emails = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((x) => x.trim().toLowerCase())
    .filter(Boolean);
  const admin = await db.user.findFirst({
    where: { email: { in: emails, mode: "insensitive" } },
    select: { id: true, role: true },
  });
  const normal = await db.user.findUnique({
    where: { email: "phase3-owner-check@example.invalid" },
    select: { id: true, role: true },
  });
  if (!admin || !normal) throw new Error("Users missing");
  const actor = { id: admin.id, role: admin.role };
  const nonAdmin = { id: normal.id, role: normal.role };
  await expectCode(() => getAdminDashboard(nonAdmin), "FORBIDDEN");
  console.log("SERVICE_ADMIN_ONLY=true");
  const tempCert = await saveCertification(actor, {
    slug: `phase6-temp-${Date.now()}`,
    name: "Phase6 temporary",
    description: "",
    isPublished: false,
    sortOrder: 999,
    examDurationMinutes: null,
    examQuestionCount: null,
    passingScorePercent: null,
    officialUrl: "",
    outlineVerifiedAt: "",
    mockExamEnabled: false,
  });
  await saveCertification(
    actor,
    {
      slug: tempCert.slug,
      name: "Phase6 updated",
      description: "updated",
      isPublished: true,
      sortOrder: 998,
      examDurationMinutes: null,
      examQuestionCount: null,
      passingScorePercent: null,
      officialUrl: "",
      outlineVerifiedAt: "",
      mockExamEnabled: false,
    },
    tempCert.id,
  );
  const tempCat = await saveCategory(actor, {
    certificationId: tempCert.id,
    slug: "temporary",
    name: "Temporary",
    description: "",
    isPublished: true,
    sortOrder: 0,
    examWeightPercent: null,
    outlineVerifiedAt: "",
  });
  await saveCategory(
    actor,
    {
      certificationId: tempCert.id,
      slug: "temporary",
      name: "Temporary updated",
      description: "",
      isPublished: true,
      sortOrder: 1,
      examWeightPercent: null,
      outlineVerifiedAt: "",
    },
    tempCat.id,
  );
  await deleteCategory(actor, tempCat.id);
  await deleteCertification(actor, tempCert.id);
  console.log("CERTIFICATION_CRUD=true");
  console.log("CATEGORY_CRUD=true");
  const certification = await db.certification.findFirst({
    where: { isPublished: true },
    select: {
      id: true,
      categories: {
        where: { isPublished: true },
        take: 1,
        select: { id: true },
      },
    },
  });
  if (!certification?.categories[0]) throw new Error("Seed data missing");
  const raw = {
    certificationId: certification.id,
    categoryId: certification.categories[0].id,
    questionText: "Phase6 CRUD verification question",
    questionType: "SINGLE" as const,
    correctChoiceCount: 1,
    difficulty: "MEDIUM" as const,
    explanation: "Verification explanation",
    sourceUrl: "",
    sourceNote: "Phase6 verification",
    verifiedAt: "2026-07-18",
    status: "DRAFT" as const,
    tags: ["phase6", "verification"],
    choices: [
      {
        choiceText: "Correct",
        isCorrect: true,
        explanation: "Correct detail",
        sortOrder: 1,
      },
      {
        choiceText: "Wrong",
        isCorrect: false,
        explanation: "Wrong detail",
        sortOrder: 2,
      },
    ],
  };
  const input = questionInputSchema.parse(raw);
  const created = await createAdminQuestion(actor, input);
  let item = await getAdminQuestion(actor, created.id);
  if (
    item.generationSource !== "MANUAL" ||
    item.status !== "DRAFT" ||
    item.choices.length !== 2 ||
    item.tags.length !== 2
  )
    throw new Error("Question create failed");
  const updatedInput = questionInputSchema.parse({
    ...raw,
    version: item.version,
    questionType: "MULTIPLE",
    correctChoiceCount: 2,
    choices: [
      ...raw.choices.map((x) => ({ ...x, isCorrect: true })),
      { choiceText: "Third", isCorrect: false, explanation: "", sortOrder: 3 },
    ],
    status: "IN_REVIEW",
  });
  await updateAdminQuestion(actor, created.id, updatedInput);
  item = await getAdminQuestion(actor, created.id);
  if (
    item.version !== 2 ||
    item.choices.length !== 3 ||
    item.status !== "IN_REVIEW"
  )
    throw new Error("Question update failed");
  await expectCode(
    () => updateAdminQuestion(actor, created.id, updatedInput),
    "VERSION_CONFLICT",
  );
  await expectCode(
    () =>
      updateAdminQuestion(nonAdmin, created.id, {
        ...updatedInput,
        version: 2,
      }),
    "FORBIDDEN",
  );
  await expectCode(
    () =>
      updateAdminQuestion(actor, "invalid-id", { ...updatedInput, version: 2 }),
    "NOT_FOUND",
  );
  console.log("QUESTION_CHOICE_CRUD=true");
  console.log("OPTIMISTIC_LOCK=true");
  console.log("INVALID_ID_AND_ACTOR=BLOCKED");
  const published = questionInputSchema.parse({
    ...raw,
    version: item.version,
    status: "PUBLISHED",
  });
  await updateAdminQuestion(actor, created.id, published);
  const search = await listAdminQuestions(actor, { q: "' OR 1=1 --", page: 1 });
  if (search.total !== 0) throw new Error("Search injection check failed");
  console.log("PUBLISH_DRAFT_SWITCH=true");
  console.log("PARAMETERIZED_SEARCH=true");
  await archiveAdminQuestion(actor, created.id);
  const archived = await db.question.findUnique({
    where: { id: created.id },
    select: { status: true, deletedAt: true },
  });
  if (archived?.status !== "ARCHIVED" || !archived.deletedAt)
    throw new Error("Archive failed");
  console.log("QUESTION_ARCHIVE=true");
}
main().finally(() => db.$disconnect());
