import "dotenv/config";
import { randomBytes, randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import { db } from "../src/lib/db";

async function main() {
  let userId = "",
    foreignSessionId = "";
  let mockCertificationId = "";
  const phase11UserIds: string[] = [];
  const questionIds: string[] = [];
  const contactEmail = `phase45-contact-${randomUUID()}@example.invalid`;
  try {
    const emails = (process.env.ADMIN_EMAILS ?? "")
      .split(",")
      .map((x) => x.trim().toLowerCase())
      .filter(Boolean);
    const admin = await db.session.findFirst({
      where: {
        user: { email: { in: emails, mode: "insensitive" }, role: "ADMIN" },
        expires: { gt: new Date() },
      },
      orderBy: { expires: "desc" },
      select: { sessionToken: true, userId: true },
    });
    if (!admin) throw new Error("Active ADMIN session required");
    const cert = await db.certification.findFirst({
      where: { isPublished: true },
      include: { categories: { where: { isPublished: true }, take: 1 } },
    });
    if (!cert?.categories[0])
      throw new Error("Published certification/category required");
    const user = await db.user.create({
      data: { email: `phase10-${randomUUID()}@example.invalid`, role: "USER" },
    });
    userId = user.id;
    const userToken = randomBytes(32).toString("hex");
    await db.session.create({
      data: {
        userId,
        sessionToken: userToken,
        expires: new Date(Date.now() + 3600000),
      },
    });
    const editor = await db.user.create({
      data: {
        email: `phase11-editor-${randomUUID()}@example.invalid`,
        role: "EDITOR",
      },
    });
    const disabled = await db.user.create({
      data: {
        email: `phase11-disabled-${randomUUID()}@example.invalid`,
        role: "USER",
        isActive: false,
      },
    });
    phase11UserIds.push(editor.id, disabled.id);
    const editorToken = randomBytes(32).toString("hex");
    const disabledToken = randomBytes(32).toString("hex");
    await db.session.createMany({
      data: [
        {
          userId: editor.id,
          sessionToken: editorToken,
          expires: new Date(Date.now() + 3600000),
        },
        {
          userId: disabled.id,
          sessionToken: disabledToken,
          expires: new Date(Date.now() + 3600000),
        },
      ],
    });
    const correctByQuestion: string[][] = [];
    for (const type of ["SINGLE", "MULTIPLE"] as const) {
      const multiple = type === "MULTIPLE";
      const question = await db.question.create({
        data: {
          certificationId: cert.id,
          categoryId: cert.categories[0].id,
          questionText: `Phase10 ${type} ${randomUUID()}`,
          questionType: type,
          correctChoiceCount: multiple ? 2 : 1,
          difficulty: "EASY",
          explanation: "Phase10正式解説",
          sourceNote: "Phase10 E2E",
          status: "PUBLISHED",
          verifiedAt: new Date(),
          createdById: admin.userId,
          updatedById: admin.userId,
          choices: {
            create: [
              {
                choiceText: "正解A",
                isCorrect: true,
                explanation: "正解",
                sortOrder: 1,
              },
              {
                choiceText: multiple ? "正解B" : "誤答B",
                isCorrect: multiple,
                explanation: multiple ? "正解" : "誤答",
                sortOrder: 2,
              },
              { choiceText: "誤答C", explanation: "誤答", sortOrder: 3 },
              { choiceText: "誤答D", explanation: "誤答", sortOrder: 4 },
            ],
          },
        },
        include: { choices: true },
      });
      questionIds.push(question.id);
      correctByQuestion.push(
        question.choices.filter((x) => x.isCorrect).map((x) => x.id),
      );
    }
    const practiceSessionId = (
      await db.practiceSession.create({
        data: {
          userId,
          certificationId: cert.id,
          target: "ALL",
          order: "SEQUENTIAL",
          requestedCount: 2,
          questions: {
            create: questionIds.map((questionId, index) => ({
              questionId,
              position: index + 1,
            })),
          },
        },
        select: { id: true },
      })
    ).id;
    foreignSessionId = (
      await db.practiceSession.create({
        data: {
          userId: admin.userId,
          certificationId: cert.id,
          target: "ALL",
          order: "SEQUENTIAL",
          requestedCount: 1,
          questions: { create: { questionId: questionIds[0], position: 1 } },
        },
        select: { id: true },
      })
    ).id;
    const mockCertification = await db.certification.create({
      data: {
        name: `Phase12 模試 ${randomUUID()}`,
        slug: `phase12-mock-${randomUUID()}`,
        description: "Phase12 E2E専用資格",
        isPublished: true,
        sortOrder: 999,
        examDurationMinutes: 10,
        examQuestionCount: 2,
        passingScorePercent: 50,
        mockExamEnabled: true,
        categories: {
          create: {
            name: "Phase12カテゴリ",
            slug: "phase12-category",
            description: "Phase12 E2E専用カテゴリ",
            sortOrder: 1,
            examWeightPercent: 100,
            isPublished: true,
            outlineVerifiedAt: new Date(),
          },
        },
      },
      include: { categories: true },
    });
    mockCertificationId = mockCertification.id;
    for (const type of ["SINGLE", "MULTIPLE"] as const) {
      const multiple = type === "MULTIPLE";
      await db.question.create({
        data: {
          certificationId: mockCertification.id,
          categoryId: mockCertification.categories[0].id,
          questionText: `Phase12 ${type} ${randomUUID()}`,
          questionType: type,
          correctChoiceCount: multiple ? 2 : 1,
          difficulty: "MEDIUM",
          explanation: "Phase12正式解説",
          sourceNote: "Phase12 E2E",
          status: "PUBLISHED",
          verifiedAt: new Date(),
          isMockExamEligible: true,
          createdById: admin.userId,
          updatedById: admin.userId,
          choices: {
            create: [
              { choiceText: "正解A", isCorrect: true, explanation: "正解", sortOrder: 1 },
              { choiceText: "選択肢B", isCorrect: multiple, explanation: multiple ? "正解" : "誤答", sortOrder: 2 },
              { choiceText: "誤答C", explanation: "誤答", sortOrder: 3 },
              { choiceText: "誤答D", explanation: "誤答", sortOrder: 4 },
            ],
          },
        },
      });
    }
    const state = {
      adminToken: admin.sessionToken,
      userToken,
      editorToken,
      disabledToken,
      editorUserId: editor.id,
      disabledUserId: disabled.id,
      certificationId: cert.id,
      categoryId: cert.categories[0].id,
      certificationSlug: cert.slug,
      categorySlug: cert.categories[0].slug,
      practiceSessionId,
      foreignSessionId,
      questionIds,
      correctByQuestion,
      mockCertificationId,
      mockCertificationName: mockCertification.name,
      contactEmail,
    };
    const child = spawnSync(
      process.execPath,
      ["node_modules/@playwright/test/cli.js", "test"],
      {
        stdio: "inherit",
        env: { ...process.env, PHASE10_E2E_STATE: JSON.stringify(state) },
        shell: false,
      },
    );
    if (child.error) throw child.error;
    if (child.status !== 0) process.exitCode = child.status ?? 1;
    if (child.status === 0) {
      const auditCount = await db.userRoleChangeLog.count({
        where: {
          targetUserId: disabled.id,
          actionType: "USER_ENABLED",
          note: "Phase11 E2E",
        },
      });
      if (auditCount !== 1)
        throw new Error("Phase11 audit log verification failed");
      console.log("Phase11 audit log verification: PASS");
    }
  } finally {
    if (mockCertificationId) {
      await db.mockExamSession
        .deleteMany({ where: { certificationId: mockCertificationId } })
        .catch(() => undefined);
      await db.question
        .deleteMany({ where: { certificationId: mockCertificationId } })
        .catch(() => undefined);
      await db.category
        .deleteMany({ where: { certificationId: mockCertificationId } })
        .catch(() => undefined);
      await db.certification
        .delete({ where: { id: mockCertificationId } })
        .catch(() => undefined);
    }
    await db.contactInquiry
      .deleteMany({ where: { email: contactEmail } })
      .catch(() => undefined);
    if (userId)
      await db.user.delete({ where: { id: userId } }).catch(() => undefined);
    if (phase11UserIds.length) {
      await db.userRoleChangeLog
        .deleteMany({
          where: {
            OR: [
              { actorUserId: { in: phase11UserIds } },
              { targetUserId: { in: phase11UserIds } },
            ],
          },
        })
        .catch(() => undefined);
      await db.user
        .deleteMany({ where: { id: { in: phase11UserIds } } })
        .catch(() => undefined);
    }
    if (foreignSessionId)
      await db.practiceSession
        .delete({ where: { id: foreignSessionId } })
        .catch(() => undefined);
    await db.question
      .deleteMany({ where: { sourceNote: "Phase10 E2E" } })
      .catch(() => undefined);
    await db.$disconnect();
  }
}

void main();
