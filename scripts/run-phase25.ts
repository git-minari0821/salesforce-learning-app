import "dotenv/config";
import { db } from "../src/lib/db";
import {
  ensurePhase25Batches,
  reconcilePhase25SampleAudits,
  runPhase25FinalReviews,
  runPhase25SampleAudits,
} from "../src/services/phase25-final-review-service";

async function main() {
  const adminEmails = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
  const admin = await db.user.findFirst({
    where: {
      role: "ADMIN",
      isActive: true,
      email: { in: adminEmails, mode: "insensitive" },
    },
    select: { id: true },
  });
  if (!admin) throw new Error("ACTIVE_ADMIN_NOT_FOUND");
  await ensurePhase25Batches(admin.id);
  await runPhase25FinalReviews();
  await runPhase25SampleAudits();
  await reconcilePhase25SampleAudits();
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "PHASE25_FAILED");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
