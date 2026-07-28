import "dotenv/config";
import { db } from "../src/lib/db";
import { phase40Plans, runPhase40 } from "../src/services/phase40-service";

async function main() {
  const slug = process.argv[2];
  const plan = phase40Plans.find((item) => item.slug === slug);
  if (!plan) throw new Error("INVALID_SLUG");
  const admin = await db.user.findFirstOrThrow({
    where: { role: "ADMIN", isActive: true },
    orderBy: { lastLoginAt: "desc" },
    select: { id: true },
  });
  await runPhase40(admin.id, plan.slug);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "PHASE40_FAILED");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
