import { db } from "../src/lib/db";

async function main() {
  const [users, questions, answers, practiceSessions, mockExamSessions, certifications, migrations] =
    await Promise.all([
      db.user.count(),
      db.question.count(),
      db.answer.count(),
      db.practiceSession.count(),
      db.mockExamSession.count(),
      db.certification.count(),
      db.$queryRaw<Array<{ count: bigint }>>`SELECT COUNT(*)::bigint AS count FROM "_prisma_migrations" WHERE "finished_at" IS NOT NULL`,
    ]);
  console.log(
    JSON.stringify({
      users,
      questions,
      answers,
      practiceSessions,
      mockExamSessions,
      certifications,
      migrations: Number(migrations[0]?.count ?? 0),
    }),
  );
}

main().finally(() => db.$disconnect());
