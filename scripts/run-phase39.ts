import "dotenv/config";
import { db } from "../src/lib/db";
import { phase39Plans, runPhase39 } from "../src/services/phase39-service";

async function main() {
  const requested = process.argv[2];
  const plans = requested
    ? phase39Plans.filter(({ slug }) => slug === requested)
    : phase39Plans;
  if (!plans.length) throw new Error("INVALID_SLUG");
  const admin = await db.user.findFirstOrThrow({
    where: { role: "ADMIN", isActive: true },
    orderBy: { lastLoginAt: "desc" },
    select: { id: true },
  });
  for (const plan of plans) {
    await runPhase39(admin.id, plan.slug);
  }
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "PHASE39_FAILED");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
