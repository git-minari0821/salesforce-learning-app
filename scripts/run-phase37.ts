import "dotenv/config";

import { db } from "../src/lib/db";
import { phase37Plans, runPhase37 } from "../src/services/phase37-service";

async function main() {
  const slug = process.argv[2];
  const admin = await db.user.findFirst({
    where: { role: "ADMIN", isActive: true },
    orderBy: { lastLoginAt: "desc" },
    select: { id: true },
  });
  if (!admin) throw new Error("ACTIVE_ADMIN_NOT_FOUND");
  const plans = slug
    ? phase37Plans.filter((item) => item.slug === slug)
    : phase37Plans;
  if (!plans.length) throw new Error("UNKNOWN_CERTIFICATION");
  for (const plan of plans) {
    await runPhase37(admin.id, plan.slug);
    console.log(JSON.stringify({ slug: plan.slug, completed: true }));
  }
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "PHASE37_FAILED");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
