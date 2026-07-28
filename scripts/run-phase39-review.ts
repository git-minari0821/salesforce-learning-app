import "dotenv/config";
import { db } from "../src/lib/db";
import {
  phase39Plans,
  reviewPhase39,
} from "../src/services/phase39-service";

async function main() {
  const slug = process.argv[2];
  const plan = phase39Plans.find((item) => item.slug === slug);
  if (!plan) throw new Error("INVALID_SLUG");
  const admin = await db.user.findFirstOrThrow({
    where: { role: "ADMIN", isActive: true },
    orderBy: { lastLoginAt: "desc" },
    select: { id: true },
  });
  await reviewPhase39(admin.id, plan.slug);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "REVIEW_FAILED");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
