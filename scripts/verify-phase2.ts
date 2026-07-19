import "dotenv/config";
import { db } from "../src/lib/db";
import {
  createSession,
  getSessionQuestion,
  PracticeServiceError,
} from "../src/services/practice-service";

async function main() {
  const adminEmails = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
  const user = await db.user.findFirst({
    where: { email: { in: adminEmails, mode: "insensitive" }, role: "ADMIN" },
    select: { id: true },
  });
  if (!user) throw new Error("Phase 1 admin user was not found");
  const certification = await db.certification.findFirst({
    where: { isPublished: true },
    select: { id: true },
  });
  if (!certification) throw new Error("Published certification was not found");

  const result = await createSession(user.id, {
    certificationId: certification.id,
    categoryIds: [],
    target: "ALL",
    order: "RANDOM",
    count: 5,
  });
  const firstQuestion = await getSessionQuestion(user.id, result.sessionId, 1);
  if (!firstQuestion || result.questionCount !== 5) {
    throw new Error("Created session is inconsistent");
  }
  console.log(`SESSION_CREATED count=${result.questionCount}`);
  console.log(`FIRST_QUESTION_AVAILABLE=true`);
  console.log(`SESSION_URL=${result.firstQuestionUrl}`);

  const favoriteCount = await db.favoriteQuestion.count({
    where: {
      userId: user.id,
      question: { certificationId: certification.id, status: "PUBLISHED" },
    },
  });
  if (favoriteCount === 0) {
    try {
      await createSession(user.id, {
        certificationId: certification.id,
        categoryIds: [],
        target: "FAVORITE",
        order: "RANDOM",
        count: 5,
      });
      throw new Error("Zero-question condition was not rejected");
    } catch (error) {
      if (
        !(error instanceof PracticeServiceError) ||
        error.code !== "NO_QUESTIONS_AVAILABLE"
      ) {
        throw error;
      }
      console.log("ZERO_QUESTION_ERROR=NO_QUESTIONS_AVAILABLE");
    }
  } else {
    console.log("ZERO_QUESTION_CHECK=SKIPPED_EXISTING_FAVORITES");
  }
}

main().finally(() => db.$disconnect());
