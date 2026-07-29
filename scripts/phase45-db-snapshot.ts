import "dotenv/config";
import { db } from "../src/lib/db";

async function main() {
  const counts = await Promise.all([
    db.user.count(),
    db.question.count(),
    db.answer.count(),
    db.practiceSession.count(),
    db.mockExamSession.count(),
    db.certification.count(),
    db.billingCustomer.count(),
    db.billingSubscription.count(),
  ]);
  console.log(
    JSON.stringify({
      users: counts[0],
      questions: counts[1],
      answers: counts[2],
      practiceSessions: counts[3],
      mockExamSessions: counts[4],
      certifications: counts[5],
      billingCustomers: counts[6],
      billingSubscriptions: counts[7],
    }),
  );
  await db.$disconnect();
}

main().catch(async (error: unknown) => {
  console.error(error instanceof Error ? error.message : "Snapshot failed.");
  await db.$disconnect();
  process.exitCode = 1;
});
